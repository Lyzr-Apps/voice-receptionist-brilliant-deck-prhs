'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  FiPhone,
  FiGrid,
  FiBook,
  FiSettings,
  FiMic,
  FiMicOff,
  FiPhoneOff,
  FiUpload,
  FiTrash2,
  FiClock,
  FiCalendar,
  FiHelpCircle,
  FiActivity,
  FiUsers,
  FiFileText,
  FiCheckCircle,
  FiAlertCircle,
  FiLoader,
  FiChevronRight,
  FiSave,
  FiPlus,
  FiFile,
  FiX,
  FiExternalLink,
} from 'react-icons/fi'
import { getDocuments, uploadAndTrainDocument, deleteDocuments } from '@/lib/ragKnowledgeBase'
import type { RAGDocument } from '@/lib/ragKnowledgeBase'

const AGENT_ID = '698f0aa7c2f68c3086997b82'
const RAG_ID = '698f0a947049059138db0069'

// ---- Mock Data ----
const mockCallLogs = [
  { id: '1', timestamp: '2026-02-13 09:15 AM', callerId: '+1 (555) 234-5678', intent: 'Appointment', duration: '3:42', outcome: 'Scheduled', summary: 'Booked dental cleaning for Feb 20 at 2:00 PM' },
  { id: '2', timestamp: '2026-02-13 09:48 AM', callerId: '+1 (555) 876-5432', intent: 'Question', duration: '1:15', outcome: 'Resolved', summary: 'Asked about office hours and parking availability' },
  { id: '3', timestamp: '2026-02-13 10:22 AM', callerId: '+1 (555) 345-6789', intent: 'Appointment', duration: '4:10', outcome: 'Scheduled', summary: 'Booked consultation for Feb 22 at 10:00 AM' },
  { id: '4', timestamp: '2026-02-13 11:05 AM', callerId: '+1 (555) 654-3210', intent: 'Question', duration: '2:30', outcome: 'Resolved', summary: 'Inquired about insurance acceptance and payment plans' },
  { id: '5', timestamp: '2026-02-13 11:45 AM', callerId: '+1 (555) 789-0123', intent: 'Question', duration: '1:48', outcome: 'Transferred', summary: 'Complex billing question -- transferred to accounts' },
  { id: '6', timestamp: '2026-02-13 01:10 PM', callerId: '+1 (555) 456-7890', intent: 'Appointment', duration: '3:05', outcome: 'Scheduled', summary: 'Rescheduled appointment from Feb 18 to Feb 25 at 3:30 PM' },
  { id: '7', timestamp: '2026-02-13 02:30 PM', callerId: '+1 (555) 321-0987', intent: 'Question', duration: '0:58', outcome: 'Resolved', summary: 'Confirmed business address and directions' },
  { id: '8', timestamp: '2026-02-13 03:15 PM', callerId: '+1 (555) 567-8901', intent: 'Appointment', duration: '2:55', outcome: 'Scheduled', summary: 'New patient appointment for Mar 1 at 9:00 AM' },
]

const mockStats = {
  totalCalls: 24,
  appointmentsScheduled: 11,
  questionsAnswered: 13,
  avgDuration: '2:35',
}

const sampleTranscript = [
  { role: 'agent', text: 'Thank you for calling. How may I assist you today?' },
  { role: 'user', text: 'I would like to schedule an appointment for next week.' },
  { role: 'agent', text: 'I would be happy to help you with that. What day works best for you?' },
  { role: 'user', text: 'Wednesday afternoon would be ideal.' },
  { role: 'agent', text: 'I have availability at 2:00 PM and 3:30 PM on Wednesday. Which would you prefer?' },
]

// ---- Helper: format file size ----
function formatFileSize(bytes?: number): string {
  if (!bytes) return 'Unknown'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1048576).toFixed(1)} MB`
}

// ---- Sidebar Navigation ----
type NavScreen = 'dashboard' | 'knowledge' | 'settings'

function Sidebar({ activeScreen, onNavigate }: { activeScreen: NavScreen; onNavigate: (s: NavScreen) => void }) {
  const navItems: { id: NavScreen; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <FiGrid size={18} /> },
    { id: 'knowledge', label: 'Knowledge Base', icon: <FiBook size={18} /> },
    { id: 'settings', label: 'Settings', icon: <FiSettings size={18} /> },
  ]

  return (
    <div className="w-[240px] min-h-screen flex flex-col border-r border-border shrink-0" style={{ background: 'hsl(20 28% 6%)' }}>
      <div className="p-5 flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: 'hsl(36 60% 31%)' }}>
          <FiPhone size={18} style={{ color: 'hsl(35 20% 95%)' }} />
        </div>
        <div>
          <h1 className="font-serif text-sm font-semibold text-foreground tracking-wide">Voice Receptionist</h1>
          <p className="text-xs text-muted-foreground">AI-Powered</p>
        </div>
      </div>
      <Separator className="opacity-30" />
      <nav className="flex-1 py-4 px-3 space-y-1">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${activeScreen === item.id ? 'text-accent-foreground' : 'text-muted-foreground hover:text-foreground'}`}
            style={activeScreen === item.id ? { background: 'hsl(20 18% 12%)' } : {}}
          >
            <span style={activeScreen === item.id ? { color: 'hsl(36 60% 31%)' } : {}}>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>
      <div className="p-4 mx-3 mb-4 rounded-lg border border-border" style={{ background: 'hsl(20 25% 7%)' }}>
        <div className="flex items-center gap-2 mb-1">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-xs font-medium text-foreground">System Active</span>
        </div>
        <p className="text-xs text-muted-foreground">Receptionist is online and ready to take calls.</p>
      </div>
    </div>
  )
}

// ---- Stat Card ----
function StatCard({ title, value, icon, color }: { title: string; value: string | number; icon: React.ReactNode; color: string }) {
  return (
    <Card className="shadow-md">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{title}</p>
            <p className="text-2xl font-serif font-bold text-foreground mt-1">{value}</p>
          </div>
          <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: color + '22', color }}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ---- Live Voice Call Section ----
function LiveVoiceCall({ showSampleData }: { showSampleData: boolean }) {
  const [callStatus, setCallStatus] = useState<'idle' | 'connecting' | 'active' | 'ended'>('idle')
  const [transcript, setTranscript] = useState<Array<{ role: string; text: string }>>([])
  const [callDuration, setCallDuration] = useState(0)
  const [isMuted, setIsMuted] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const wsRef = useRef<WebSocket | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const nextPlayTimeRef = useRef<number>(0)
  const isMutedRef = useRef(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const transcriptEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    isMutedRef.current = isMuted
  }, [isMuted])

  useEffect(() => {
    if (transcriptEndRef.current) {
      transcriptEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [transcript])

  useEffect(() => {
    if (callStatus === 'active') {
      timerRef.current = setInterval(() => {
        setCallDuration((prev) => prev + 1)
      }, 1000)
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [callStatus])

  useEffect(() => {
    if (showSampleData && callStatus === 'idle') {
      setTranscript(sampleTranscript)
    }
    if (!showSampleData && callStatus === 'idle') {
      setTranscript([])
    }
  }, [showSampleData, callStatus])

  const cleanup = useCallback(() => {
    if (processorRef.current) {
      processorRef.current.disconnect()
      processorRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close()
      audioContextRef.current = null
    }
    nextPlayTimeRef.current = 0
  }, [])

  const startCall = async () => {
    setCallStatus('connecting')
    setTranscript([])
    setCallDuration(0)
    setErrorMsg(null)

    try {
      const res = await fetch('https://voice-sip.studio.lyzr.ai/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: AGENT_ID }),
      })
      const data = await res.json()
      const wsUrl = data.wsUrl
      const sampleRate = data.audioConfig?.sampleRate || 24000

      const audioContext = new AudioContext({ sampleRate })
      audioContextRef.current = audioContext
      nextPlayTimeRef.current = audioContext.currentTime

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { sampleRate, channelCount: 1, echoCancellation: true, noiseSuppression: true },
      })
      streamRef.current = stream
      const source = audioContext.createMediaStreamSource(stream)

      const processor = audioContext.createScriptProcessor(4096, 1, 1)
      const silentGain = audioContext.createGain()
      silentGain.gain.value = 0
      silentGain.connect(audioContext.destination)
      source.connect(processor)
      processor.connect(silentGain)
      processorRef.current = processor

      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      ws.onopen = () => {
        setCallStatus('active')
      }

      processor.onaudioprocess = (e) => {
        if (ws.readyState === WebSocket.OPEN && !isMutedRef.current) {
          const pcmData = e.inputBuffer.getChannelData(0)
          const int16 = new Int16Array(pcmData.length)
          for (let i = 0; i < pcmData.length; i++) {
            int16[i] = Math.max(-32768, Math.min(32767, Math.floor(pcmData[i] * 32768)))
          }
          const base64 = btoa(String.fromCharCode(...new Uint8Array(int16.buffer)))
          ws.send(JSON.stringify({ type: 'audio', audio: base64, sampleRate }))
        }
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)
          if (msg.type === 'audio' && msg.audio) {
            const binaryStr = atob(msg.audio)
            const bytes = new Uint8Array(binaryStr.length)
            for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i)
            const int16Arr = new Int16Array(bytes.buffer)
            const floatArr = new Float32Array(int16Arr.length)
            for (let i = 0; i < int16Arr.length; i++) floatArr[i] = int16Arr[i] / 32768

            const buffer = audioContext.createBuffer(1, floatArr.length, sampleRate)
            buffer.copyToChannel(floatArr, 0)
            const sourceNode = audioContext.createBufferSource()
            sourceNode.buffer = buffer
            sourceNode.connect(audioContext.destination)

            const now = audioContext.currentTime
            const startTime = Math.max(now, nextPlayTimeRef.current)
            sourceNode.start(startTime)
            nextPlayTimeRef.current = startTime + buffer.duration
          } else if (msg.type === 'transcript') {
            setTranscript((prev) => [...prev, { role: msg.role || 'agent', text: msg.text || msg.transcript || '' }])
          } else if (msg.type === 'thinking') {
            // Agent processing indicator
          } else if (msg.type === 'error') {
            console.error('Voice error:', msg)
            setErrorMsg(msg.message || 'An error occurred during the call.')
          }
        } catch (e) {
          console.error('Message parse error:', e)
        }
      }

      ws.onclose = () => {
        setCallStatus('ended')
        cleanup()
      }

      ws.onerror = () => {
        setErrorMsg('WebSocket connection error. Please try again.')
        setCallStatus('ended')
        cleanup()
      }
    } catch (err) {
      console.error('Failed to start call:', err)
      setErrorMsg('Failed to start call. Please check your microphone permissions.')
      setCallStatus('idle')
    }
  }

  const endCall = () => {
    if (wsRef.current) {
      wsRef.current.close()
    }
    cleanup()
    setCallStatus('ended')
  }

  const formatDuration = (seconds: number): string => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  return (
    <Card className="shadow-lg border-border">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'hsl(36 60% 31%)', color: 'hsl(35 20% 95%)' }}>
              <FiPhone size={20} />
            </div>
            <div>
              <CardTitle className="font-serif text-base">Test Voice Receptionist</CardTitle>
              <CardDescription className="text-xs">Start a live test call to interact with the AI receptionist</CardDescription>
            </div>
          </div>
          <Badge variant={callStatus === 'active' ? 'default' : callStatus === 'connecting' ? 'secondary' : 'outline'} className="text-xs">
            {callStatus === 'idle' && 'Ready'}
            {callStatus === 'connecting' && 'Connecting...'}
            {callStatus === 'active' && `Active ${formatDuration(callDuration)}`}
            {callStatus === 'ended' && 'Call Ended'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {errorMsg && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
            <FiAlertCircle size={16} />
            {errorMsg}
          </div>
        )}

        <div className="relative rounded-lg border border-border p-4 min-h-[200px] max-h-[300px] overflow-y-auto" style={{ background: 'hsl(20 30% 4%)' }}>
          {transcript.length === 0 && callStatus !== 'active' && callStatus !== 'connecting' && (
            <div className="flex flex-col items-center justify-center h-[180px] text-muted-foreground">
              <FiMic size={32} className="mb-3 opacity-30" />
              <p className="text-sm">Click &quot;Start Call&quot; to begin a test conversation</p>
              <p className="text-xs mt-1 opacity-60">You will need to allow microphone access</p>
            </div>
          )}
          {callStatus === 'connecting' && transcript.length === 0 && (
            <div className="flex flex-col items-center justify-center h-[180px] text-muted-foreground">
              <FiLoader size={32} className="mb-3 animate-spin" />
              <p className="text-sm">Connecting to voice receptionist...</p>
            </div>
          )}
          {transcript.length > 0 && (
            <div className="space-y-3">
              {transcript.map((entry, i) => (
                <div key={i} className={`flex ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] px-3 py-2 rounded-lg text-sm ${entry.role === 'user' ? 'bg-accent text-accent-foreground' : 'bg-secondary text-secondary-foreground'}`}>
                    <span className="text-xs font-medium opacity-70 block mb-0.5">{entry.role === 'user' ? 'You' : 'Receptionist'}</span>
                    {entry.text}
                  </div>
                </div>
              ))}
              <div ref={transcriptEndRef} />
            </div>
          )}
          {callStatus === 'active' && (
            <div className="flex items-center gap-2 mt-3 text-muted-foreground">
              <div className="flex gap-1 items-center">
                <span className="w-1.5 h-3 bg-accent rounded-full animate-pulse" />
                <span className="w-1.5 h-4 bg-accent rounded-full animate-pulse" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-2 bg-accent rounded-full animate-pulse" style={{ animationDelay: '300ms' }} />
                <span className="w-1.5 h-5 bg-accent rounded-full animate-pulse" style={{ animationDelay: '450ms' }} />
                <span className="w-1.5 h-3 bg-accent rounded-full animate-pulse" style={{ animationDelay: '600ms' }} />
              </div>
              <span className="text-xs">Listening...</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          {callStatus === 'idle' || callStatus === 'ended' ? (
            <Button onClick={startCall} className="flex-1 gap-2" style={{ background: 'hsl(36 60% 31%)', color: 'hsl(35 20% 95%)' }}>
              <FiPhone size={16} />
              Start Call
            </Button>
          ) : (
            <>
              <Button onClick={() => setIsMuted(!isMuted)} variant="outline" className="gap-2">
                {isMuted ? <FiMicOff size={16} /> : <FiMic size={16} />}
                {isMuted ? 'Unmute' : 'Mute'}
              </Button>
              <Button onClick={endCall} variant="destructive" className="flex-1 gap-2">
                <FiPhoneOff size={16} />
                End Call
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// ---- Dashboard Screen ----
function DashboardScreen({ showSampleData }: { showSampleData: boolean }) {
  const stats = showSampleData ? mockStats : { totalCalls: 0, appointmentsScheduled: 0, questionsAnswered: 0, avgDuration: '0:00' }
  const logs = showSampleData ? mockCallLogs : []

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-xl font-bold text-foreground">Dashboard</h2>
        <p className="text-sm text-muted-foreground mt-1">Monitor call activity and test the voice receptionist</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Calls Today" value={stats.totalCalls} icon={<FiPhone size={20} />} color="hsl(27 61% 35%)" />
        <StatCard title="Appointments Scheduled" value={stats.appointmentsScheduled} icon={<FiCalendar size={20} />} color="hsl(36 60% 31%)" />
        <StatCard title="Questions Answered" value={stats.questionsAnswered} icon={<FiHelpCircle size={20} />} color="hsl(30 50% 40%)" />
        <StatCard title="Avg. Call Duration" value={stats.avgDuration} icon={<FiClock size={20} />} color="hsl(20 45% 45%)" />
      </div>

      <LiveVoiceCall showSampleData={showSampleData} />

      <Card className="shadow-md">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="font-serif text-base">Call Log</CardTitle>
              <CardDescription className="text-xs">Recent inbound call activity</CardDescription>
            </div>
            <Badge variant="outline" className="text-xs">{logs.length} calls</Badge>
          </div>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <FiActivity size={32} className="mb-3 opacity-30" />
              <p className="text-sm">No call logs yet</p>
              <p className="text-xs mt-1 opacity-60">Enable sample data to see example call logs</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Time</TableHead>
                    <TableHead className="text-xs">Caller</TableHead>
                    <TableHead className="text-xs">Intent</TableHead>
                    <TableHead className="text-xs">Duration</TableHead>
                    <TableHead className="text-xs">Outcome</TableHead>
                    <TableHead className="text-xs">Summary</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.id} className="hover:bg-secondary/50 transition-colors">
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{log.timestamp}</TableCell>
                      <TableCell className="text-xs font-medium">{log.callerId}</TableCell>
                      <TableCell>
                        <Badge variant={log.intent === 'Appointment' ? 'default' : 'secondary'} className="text-xs">
                          {log.intent === 'Appointment' ? <FiCalendar size={10} className="mr-1" /> : <FiHelpCircle size={10} className="mr-1" />}
                          {log.intent}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{log.duration}</TableCell>
                      <TableCell>
                        <Badge variant={log.outcome === 'Scheduled' ? 'default' : log.outcome === 'Resolved' ? 'secondary' : 'outline'} className="text-xs">
                          {log.outcome === 'Scheduled' && <FiCheckCircle size={10} className="mr-1" />}
                          {log.outcome === 'Resolved' && <FiCheckCircle size={10} className="mr-1" />}
                          {log.outcome === 'Transferred' && <FiExternalLink size={10} className="mr-1" />}
                          {log.outcome}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-[250px] truncate">{log.summary}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ---- Knowledge Base Screen ----
function KnowledgeBaseScreen() {
  const [documents, setDocuments] = useState<RAGDocument[]>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [activeCategory, setActiveCategory] = useState('all')
  const [faqEntries, setFaqEntries] = useState<Array<{ question: string; answer: string }>>([{ question: '', answer: '' }])
  const fileInputRef = useRef<HTMLInputElement>(null)

  const categories = [
    { id: 'all', label: 'All Documents', icon: <FiFileText size={16} /> },
    { id: 'hours', label: 'Hours', icon: <FiClock size={16} /> },
    { id: 'services', label: 'Services', icon: <FiActivity size={16} /> },
    { id: 'pricing', label: 'Pricing', icon: <FiCheckCircle size={16} /> },
    { id: 'policies', label: 'Policies', icon: <FiBook size={16} /> },
  ]

  const fetchDocs = useCallback(async () => {
    setLoading(true)
    setError(null)
    const result = await getDocuments(RAG_ID)
    if (result.success) {
      setDocuments(Array.isArray(result.documents) ? result.documents : [])
    } else {
      setError(result.error || 'Failed to fetch documents')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchDocs()
  }, [fetchDocs])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError(null)
    setSuccessMsg(null)
    const result = await uploadAndTrainDocument(RAG_ID, file)
    if (result.success) {
      setSuccessMsg(`"${file.name}" uploaded and trained successfully.`)
      await fetchDocs()
    } else {
      setError(result.error || 'Upload failed')
    }
    setUploading(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleDeleteDoc = async (fileName: string) => {
    setError(null)
    setSuccessMsg(null)
    const result = await deleteDocuments(RAG_ID, [fileName])
    if (result.success) {
      setSuccessMsg(`"${fileName}" deleted successfully.`)
      setDocuments((prev) => prev.filter((d) => d.fileName !== fileName))
    } else {
      setError(result.error || 'Delete failed')
    }
  }

  const addFaqEntry = () => {
    setFaqEntries((prev) => [...prev, { question: '', answer: '' }])
  }

  const removeFaqEntry = (index: number) => {
    setFaqEntries((prev) => prev.filter((_, i) => i !== index))
  }

  const updateFaqEntry = (index: number, field: 'question' | 'answer', value: string) => {
    setFaqEntries((prev) => prev.map((entry, i) => (i === index ? { ...entry, [field]: value } : entry)))
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-xl font-bold text-foreground">Knowledge Base</h2>
        <p className="text-sm text-muted-foreground mt-1">Manage the information your receptionist uses to answer questions</p>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
          <FiAlertCircle size={16} />
          {error}
        </div>
      )}
      {successMsg && (
        <div className="flex items-center gap-2 p-3 rounded-lg text-sm" style={{ background: 'hsl(140 40% 15%)', color: 'hsl(140 60% 60%)' }}>
          <FiCheckCircle size={16} />
          {successMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1">
          <Card className="shadow-md">
            <CardHeader className="pb-2">
              <CardTitle className="font-serif text-sm">Categories</CardTitle>
            </CardHeader>
            <CardContent className="p-2">
              <div className="space-y-1">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${activeCategory === cat.id ? 'text-accent-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'}`}
                    style={activeCategory === cat.id ? { background: 'hsl(20 18% 12%)' } : {}}
                  >
                    <span style={activeCategory === cat.id ? { color: 'hsl(36 60% 31%)' } : {}}>{cat.icon}</span>
                    {cat.label}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-3 space-y-6">
          <Card className="shadow-md">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="font-serif text-base">Documents</CardTitle>
                  <CardDescription className="text-xs">Upload PDF, DOCX, or TXT files to train the receptionist</CardDescription>
                </div>
                <div>
                  <Button onClick={() => fileInputRef.current?.click()} disabled={uploading} size="sm" className="gap-2" style={{ background: 'hsl(36 60% 31%)', color: 'hsl(35 20% 95%)' }}>
                    {uploading ? <FiLoader size={14} className="animate-spin" /> : <FiUpload size={14} />}
                    {uploading ? 'Uploading...' : 'Upload File'}
                  </Button>
                  <input ref={fileInputRef} type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={handleFileUpload} />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8 text-muted-foreground">
                  <FiLoader size={20} className="animate-spin mr-2" />
                  Loading documents...
                </div>
              ) : documents.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground border-2 border-dashed border-border rounded-lg">
                  <FiFile size={32} className="mb-3 opacity-30" />
                  <p className="text-sm">No documents uploaded yet</p>
                  <p className="text-xs mt-1 opacity-60">Upload documents to train the receptionist&apos;s knowledge base</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {documents.map((doc, idx) => (
                    <div key={doc.id || idx} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-muted">
                          <FiFileText size={16} className="text-muted-foreground" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">{doc.fileName}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <Badge variant="outline" className="text-xs">{doc.fileType?.toUpperCase?.() ?? 'FILE'}</Badge>
                            <span className="text-xs text-muted-foreground">{formatFileSize(doc.fileSize)}</span>
                            {doc.status && (
                              <Badge variant={doc.status === 'active' ? 'default' : doc.status === 'processing' ? 'secondary' : 'destructive'} className="text-xs">
                                {doc.status}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => handleDeleteDoc(doc.fileName)} className="text-muted-foreground hover:text-destructive">
                        <FiTrash2 size={14} />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-md">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="font-serif text-base">FAQ Entries</CardTitle>
                  <CardDescription className="text-xs">Add common questions and answers for the receptionist</CardDescription>
                </div>
                <Button onClick={addFaqEntry} variant="outline" size="sm" className="gap-2">
                  <FiPlus size={14} />
                  Add FAQ
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {faqEntries.map((entry, idx) => (
                  <div key={idx} className="p-4 rounded-lg bg-secondary/30 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-muted-foreground">FAQ #{idx + 1}</span>
                      {faqEntries.length > 1 && (
                        <Button variant="ghost" size="sm" onClick={() => removeFaqEntry(idx)} className="text-muted-foreground hover:text-destructive h-6 w-6 p-0">
                          <FiX size={12} />
                        </Button>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs">Question</Label>
                      <Input placeholder="e.g., What are your business hours?" value={entry.question} onChange={(e) => updateFaqEntry(idx, 'question', e.target.value)} className="text-sm" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs">Answer</Label>
                      <Textarea placeholder="Enter the answer..." value={entry.answer} onChange={(e) => updateFaqEntry(idx, 'answer', e.target.value)} className="text-sm min-h-[60px]" />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex justify-end">
                <Button className="gap-2" style={{ background: 'hsl(36 60% 31%)', color: 'hsl(35 20% 95%)' }}>
                  <FiSave size={14} />
                  Save Changes
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

// ---- Settings Screen ----
function SettingsScreen() {
  const [settings, setSettings] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('voice_receptionist_settings')
      if (saved) {
        try {
          return JSON.parse(saved)
        } catch {
          // fall through to defaults
        }
      }
    }
    return {
      businessName: '',
      greetingMessage: '',
      operatingHoursStart: '09:00',
      operatingHoursEnd: '17:00',
      workDays: 'Monday - Friday',
      voiceStyle: 'Professional',
      voiceSpeed: 'Normal',
      language: 'English',
      appointmentSlotDuration: '30',
      maxDailyAppointments: '20',
      bookingBuffer: '15',
      confirmationEnabled: true,
      reminderEnabled: true,
    }
  })

  const [saved, setSaved] = useState(false)

  const updateSetting = (key: string, value: string | boolean) => {
    setSettings((prev: Record<string, string | boolean>) => ({ ...prev, [key]: value }))
    setSaved(false)
  }

  const handleSave = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('voice_receptionist_settings', JSON.stringify(settings))
    }
    setSaved(true)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-serif text-xl font-bold text-foreground">Settings</h2>
          <p className="text-sm text-muted-foreground mt-1">Configure your voice receptionist behavior and preferences</p>
        </div>
        <Button onClick={handleSave} className="gap-2" style={{ background: 'hsl(36 60% 31%)', color: 'hsl(35 20% 95%)' }}>
          <FiSave size={14} />
          {saved ? 'Saved' : 'Save Settings'}
        </Button>
      </div>

      {saved && (
        <div className="flex items-center gap-2 p-3 rounded-lg text-sm" style={{ background: 'hsl(140 40% 15%)', color: 'hsl(140 60% 60%)' }}>
          <FiCheckCircle size={16} />
          Settings saved successfully.
        </div>
      )}

      <Tabs defaultValue="business" className="w-full">
        <TabsList className="w-full justify-start bg-secondary/50">
          <TabsTrigger value="business" className="gap-2 text-xs">
            <FiUsers size={14} />
            Business Profile
          </TabsTrigger>
          <TabsTrigger value="voice" className="gap-2 text-xs">
            <FiMic size={14} />
            Voice Settings
          </TabsTrigger>
          <TabsTrigger value="appointments" className="gap-2 text-xs">
            <FiCalendar size={14} />
            Appointments
          </TabsTrigger>
        </TabsList>

        <TabsContent value="business" className="mt-4 space-y-4">
          <Card className="shadow-md">
            <CardHeader className="pb-3">
              <CardTitle className="font-serif text-base">Business Profile</CardTitle>
              <CardDescription className="text-xs">Basic information about your business</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label className="text-xs font-medium">Business Name</Label>
                <Input placeholder="Enter your business name" value={settings.businessName} onChange={(e) => updateSetting('businessName', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-medium">Greeting Message</Label>
                <Textarea placeholder="e.g., Thank you for calling [Business Name]. How may I assist you today?" value={settings.greetingMessage} onChange={(e) => updateSetting('greetingMessage', e.target.value)} className="min-h-[80px]" />
                <p className="text-xs text-muted-foreground">This is what the receptionist will say when answering a call.</p>
              </div>
              <Separator />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-medium">Work Days</Label>
                  <Input value={settings.workDays} onChange={(e) => updateSetting('workDays', e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-medium">Opening Time</Label>
                  <Input type="time" value={settings.operatingHoursStart} onChange={(e) => updateSetting('operatingHoursStart', e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-medium">Closing Time</Label>
                  <Input type="time" value={settings.operatingHoursEnd} onChange={(e) => updateSetting('operatingHoursEnd', e.target.value)} />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="voice" className="mt-4 space-y-4">
          <Card className="shadow-md">
            <CardHeader className="pb-3">
              <CardTitle className="font-serif text-base">Voice Configuration</CardTitle>
              <CardDescription className="text-xs">Current voice settings for the receptionist</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-medium">Voice Style</Label>
                  <Select value={settings.voiceStyle} onValueChange={(v) => updateSetting('voiceStyle', v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Professional">Professional</SelectItem>
                      <SelectItem value="Friendly">Friendly</SelectItem>
                      <SelectItem value="Formal">Formal</SelectItem>
                      <SelectItem value="Casual">Casual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-medium">Speaking Speed</Label>
                  <Select value={settings.voiceSpeed} onValueChange={(v) => updateSetting('voiceSpeed', v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Slow">Slow</SelectItem>
                      <SelectItem value="Normal">Normal</SelectItem>
                      <SelectItem value="Fast">Fast</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-medium">Language</Label>
                  <Select value={settings.language} onValueChange={(v) => updateSetting('language', v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="English">English</SelectItem>
                      <SelectItem value="Spanish">Spanish</SelectItem>
                      <SelectItem value="French">French</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Separator />
              <div className="p-4 rounded-lg bg-secondary/30">
                <div className="flex items-center gap-2 mb-2">
                  <FiActivity size={14} className="text-muted-foreground" />
                  <span className="text-xs font-medium text-muted-foreground">Agent Details</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-muted-foreground">Agent ID:</span>
                    <span className="ml-2 text-foreground font-mono">{AGENT_ID}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Type:</span>
                    <span className="ml-2 text-foreground">Voice (WebSocket)</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Protocol:</span>
                    <span className="ml-2 text-foreground">PCM16 Audio over WSS</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Status:</span>
                    <span className="ml-2 text-foreground inline-flex items-center gap-1">
                      <span className="inline-block w-1.5 h-1.5 bg-green-500 rounded-full" />
                      Active
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="appointments" className="mt-4 space-y-4">
          <Card className="shadow-md">
            <CardHeader className="pb-3">
              <CardTitle className="font-serif text-base">Appointment Settings</CardTitle>
              <CardDescription className="text-xs">Configure how the receptionist handles appointment booking</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-medium">Slot Duration (minutes)</Label>
                  <Select value={settings.appointmentSlotDuration} onValueChange={(v) => updateSetting('appointmentSlotDuration', v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="15">15 minutes</SelectItem>
                      <SelectItem value="30">30 minutes</SelectItem>
                      <SelectItem value="45">45 minutes</SelectItem>
                      <SelectItem value="60">60 minutes</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-medium">Max Daily Appointments</Label>
                  <Input type="number" value={settings.maxDailyAppointments} onChange={(e) => updateSetting('maxDailyAppointments', e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-medium">Buffer Between Slots (min)</Label>
                  <Select value={settings.bookingBuffer} onValueChange={(v) => updateSetting('bookingBuffer', v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">No buffer</SelectItem>
                      <SelectItem value="5">5 minutes</SelectItem>
                      <SelectItem value="10">10 minutes</SelectItem>
                      <SelectItem value="15">15 minutes</SelectItem>
                      <SelectItem value="30">30 minutes</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Separator />
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">Booking Confirmation</p>
                    <p className="text-xs text-muted-foreground">Ask caller to confirm appointment details before booking</p>
                  </div>
                  <Switch checked={settings.confirmationEnabled} onCheckedChange={(checked) => updateSetting('confirmationEnabled', checked)} />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">Appointment Reminders</p>
                    <p className="text-xs text-muted-foreground">Enable automated reminder calls before appointments</p>
                  </div>
                  <Switch checked={settings.reminderEnabled} onCheckedChange={(checked) => updateSetting('reminderEnabled', checked)} />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

// ---- Agent Info Panel ----
function AgentInfoPanel() {
  return (
    <Card className="shadow-md mt-6">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'hsl(36 60% 31%)', color: 'hsl(35 20% 95%)' }}>
              <FiPhone size={14} />
            </div>
            <div>
              <p className="text-xs font-medium text-foreground">Voice Receptionist Agent</p>
              <p className="text-xs text-muted-foreground">Voice Agent (WebSocket) -- Handles inbound calls, scheduling, and Q&A</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-green-500" />
            <span className="text-xs text-muted-foreground">Online</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ---- Main Page ----
export default function Page() {
  const [activeScreen, setActiveScreen] = useState<NavScreen>('dashboard')
  const [showSampleData, setShowSampleData] = useState(false)

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar activeScreen={activeScreen} onNavigate={setActiveScreen} />

      <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
        <header className="h-14 border-b border-border flex items-center justify-between px-6 shrink-0" style={{ background: 'hsl(20 25% 7%)' }}>
          <div className="flex items-center gap-2">
            <FiChevronRight size={14} className="text-muted-foreground" />
            <span className="text-sm font-medium text-foreground capitalize">
              {activeScreen === 'knowledge' ? 'Knowledge Base' : activeScreen}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Label htmlFor="sample-data-toggle" className="text-xs text-muted-foreground cursor-pointer">
              Sample Data
            </Label>
            <Switch id="sample-data-toggle" checked={showSampleData} onCheckedChange={setShowSampleData} />
          </div>
        </header>

        <ScrollArea className="flex-1">
          <main className="p-6 max-w-7xl">
            {activeScreen === 'dashboard' && <DashboardScreen showSampleData={showSampleData} />}
            {activeScreen === 'knowledge' && <KnowledgeBaseScreen />}
            {activeScreen === 'settings' && <SettingsScreen />}
            <AgentInfoPanel />
          </main>
        </ScrollArea>
      </div>
    </div>
  )
}
