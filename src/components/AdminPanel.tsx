'use client';
import { useState, useEffect } from 'react';
import { Key, Save, Loader2, Check, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { Button, Input, Card } from '@/components/ui';

export default function AdminPanel() {
  const [password, setPassword] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [keyStatus, setKeyStatus] = useState<{ hasKey: boolean; keyPrefix: string | null } | null>(null);

  const checkKeyStatus = async () => { if (!password) return; try { const res = await fetch(\/api/admin/api-key?password=\\); if (res.ok) { const data = await res.json(); setKeyStatus(data); } } catch {} };

  useEffect(() => { const t = setTimeout(checkKeyStatus, 500); return () => clearTimeout(t); }, [password]);

  const handleSave = async () => {
    if (!apiKey || (!apiKey.startsWith('sk-') && !apiKey.startsWith('nvapi-'))) { setMessage({ type: 'error', text: 'Enter a valid OpenAI (sk-...) or NVIDIA (nvapi-...) API key' }); return; }
    setIsLoading(true); setMessage(null);
    try {
      const res = await fetch('/api/admin/api-key', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password, apiKey }) });
      const data = await res.json(); if (!res.ok) throw new Error(data.error || 'Failed to save');
      setMessage({ type: 'success', text: 'API key saved successfully!' }); setApiKey(''); checkKeyStatus();
    } catch (err) { setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Failed to save' }); }
    finally { setIsLoading(false); }
  };

  return (
    <Card className='p-6 max-w-md mx-auto'><div className='flex items-center gap-2 mb-6'><Key className='w-6 h-6 text-purple-500' /><h2 className='text-2xl font-bold'>Admin: API Configuration</h2></div><p className='text-gray-500 mb-6'>Configure the API key for AI story generation. Supports both OpenAI and NVIDIA APIs.</p><div className='space-y-4'><Input label='Admin Password' type='password' value={password} onChange={(e) => setPassword(e.target.value)} placeholder='Enter admin password' />{keyStatus && (<div className={\p-3 rounded-lg \\}><div className='flex items-center justify-between'><span className='text-sm'>{keyStatus.hasKey ? <>API Key configured: <code className='ml-1'>{keyStatus.keyPrefix}</code></> : 'No API key configured'}</span></div></div>)}<div><label className='block text-sm font-medium mb-2'>New API Key {keyStatus?.hasKey ? '(will replace existing)' : ''}</label><div className='relative'><Input type={showKey ? 'text' : 'password'} value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder='sk-... or nvapi-...' className='pr-10' /><button type='button' onClick={() => setShowKey(!showKey)} className='absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600'>{showKey ? <EyeOff className='w-5 h-5' /> : <Eye className='w-5 h-5' />}</button></div><p className='text-xs text-gray-500 mt-1'>OpenAI keys start with <code>sk-</code>, NVIDIA keys start with <code>nvapi-</code></p></div>{message && (<div className={\lex items-center gap-2 p-3 rounded-lg \\}>{message.type === 'success' ? <Check className='w-5 h-5' /> : <AlertCircle className='w-5 h-5' />}<span>{message.text}</span></div>)}<Button onClick={handleSave} disabled={isLoading || !password || !apiKey} className='w-full' size='lg'>{isLoading ? (<><Loader2 className='w-5 h-5 mr-2 animate-spin' />Saving...</>) : (<><Save className='w-5 h-5 mr-2' />Save API Key</>)}</Button><p className='text-xs text-gray-500 text-center'>Key is stored in server memory. For production, use encrypted database storage.</p></div></Card>
  );
}