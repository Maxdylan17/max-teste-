
import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, User } from 'lucide-react';
import { createChat } from '../services/geminiService';
import { ChatMessage } from '../types';
import { marked } from 'marked';

const Chatbot: React.FC = () => {
    const [chat, setChat] = useState<any>(null); // State to hold the chat instance
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // Initialize chat on component mount
        const initChat = async () => {
            const chatInstance = await createChat();
            setChat(chatInstance);
            setMessages([{ role: 'model', content: "Olá! Sou seu assistente de marketing. Como posso ajudar hoje?" }]);
        };
        initChat();
    }, []);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = async () => {
        if (!input.trim() || !chat || isLoading) return;

        const userMessage: ChatMessage = { role: 'user', content: input };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            const stream = await chat.sendMessageStream({ message: input });
            let modelResponse = '';
            setMessages(prev => [...prev, { role: 'model', content: '' }]);

            for await (const chunk of stream) {
                modelResponse += chunk.text;
                setMessages(prev => {
                    const newMessages = [...prev];
                    newMessages[newMessages.length - 1].content = modelResponse;
                    return newMessages;
                });
            }

        } catch (error) {
            console.error(error);
            setMessages(prev => [...prev, { role: 'model', content: "Desculpe, ocorreu um erro. Tente novamente." }]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="max-w-3xl mx-auto h-[calc(100vh-8rem)] flex flex-col bg-slate-800/50 rounded-lg shadow-xl">
            <div className="p-4 border-b border-slate-700">
                <h1 className="text-xl font-bold text-white">Chatbot de Marketing</h1>
            </div>
            <div className="flex-1 p-4 overflow-y-auto space-y-4">
                {messages.map((msg, index) => (
                    <div key={index} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        {msg.role === 'model' && (
                            <div className="w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center flex-shrink-0">
                                <Bot size={20} />
                            </div>
                        )}
                        <div className={`max-w-lg p-3 rounded-lg ${msg.role === 'user' ? 'bg-primary-600' : 'bg-slate-700'}`}>
                            <div className="prose prose-invert prose-p:my-0 text-white" dangerouslySetInnerHTML={{ __html: marked.parse(msg.content) }}></div>
                        </div>
                         {msg.role === 'user' && (
                            <div className="w-8 h-8 rounded-full bg-slate-600 flex items-center justify-center flex-shrink-0">
                                <User size={20} />
                            </div>
                        )}
                    </div>
                ))}
                 {isLoading && messages[messages.length - 1].role === 'user' && (
                     <div className="flex gap-3 justify-start">
                        <div className="w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center flex-shrink-0">
                            <Bot size={20} />
                        </div>
                        <div className="p-3 bg-slate-700 rounded-lg">
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 bg-slate-300 rounded-full animate-bounce"></span>
                                <span className="w-2 h-2 bg-slate-300 rounded-full animate-bounce delay-150"></span>
                                <span className="w-2 h-2 bg-slate-300 rounded-full animate-bounce delay-300"></span>
                            </div>
                        </div>
                    </div>
                 )}
                <div ref={messagesEndRef} />
            </div>
            <div className="p-4 border-t border-slate-700">
                <div className="relative">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                        placeholder="Pergunte algo sobre marketing..."
                        className="w-full bg-slate-700 border border-slate-600 rounded-lg p-3 pr-12 text-slate-100"
                        disabled={!chat || isLoading}
                    />
                    <button onClick={handleSend} disabled={!chat || isLoading} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white disabled:text-slate-600">
                        <Send />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Chatbot;
