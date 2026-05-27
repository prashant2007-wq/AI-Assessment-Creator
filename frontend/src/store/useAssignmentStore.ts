import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';

const BACKEND_URL = 'http://localhost:5001';

export interface IQuestion {
  text: string;
  difficulty: 'Easy' | 'Moderate' | 'Hard';
  marks: number;
}

export interface ISection {
  title: string;
  instruction: string;
  questions: IQuestion[];
}

export interface IAssignment {
  _id: string;
  title: string;
  dueDate: string;
  questionTypes: string[];
  sectionDistribution: {
    sectionName: string;
    questionType: string;
    questionsCount: number;
    marksPerQuestion: number;
  }[];
  difficultyBalance: 'Easy' | 'Moderate' | 'Hard' | 'Balanced';
  additionalInstructions?: string;
  uploadedFile?: {
    fileName: string;
    contentText: string;
  };
  status: 'pending' | 'generating' | 'completed' | 'failed';
  progress: number;
  progressText: string;
  generatedPaper?: {
    sections: ISection[];
  };
  createdAt: string;
  updatedAt: string;
}

interface AssignmentState {
  assignments: IAssignment[];
  currentAssignment: IAssignment | null;
  loading: boolean;
  error: string | null;
  
  // Real-time generator overlays
  isGenerating: boolean;
  generatingProgress: number;
  progressText: string;
  activeGeneratedId: string | null;

  // Actions
  fetchAssignments: () => Promise<void>;
  fetchAssignment: (id: string) => Promise<IAssignment | null>;
  createAssignment: (data: Omit<IAssignment, '_id' | 'status' | 'progress' | 'progressText' | 'createdAt' | 'updatedAt'>) => Promise<IAssignment | null>;
  regenerateAssignment: (id: string) => Promise<void>;
  deleteAssignment: (id: string) => Promise<void>;
  
  // WebSockets
  connectSocket: (assignmentId: string, onCompleted?: (id: string) => void) => void;
  disconnectSocket: () => void;
}

// Module-level socket instance
let socket: Socket | null = null;

export const useAssignmentStore = create<AssignmentState>((set, get) => ({
  assignments: [],
  currentAssignment: null,
  loading: false,
  error: null,

  isGenerating: false,
  generatingProgress: 0,
  progressText: '',
  activeGeneratedId: null,

  fetchAssignments: async () => {
    set({ loading: true, error: null });
    try {
      const response = await fetch(`${BACKEND_URL}/api/assignments`);
      if (!response.ok) throw new Error('Failed to fetch assignments');
      const data = await response.json();
      set({ assignments: data, loading: false });
    } catch (err: unknown) {
      const msg = (err instanceof Error) ? err.message : String(err);
      set({ error: msg || 'Failed to fetch assignments', loading: false });
    }
  },

  fetchAssignment: async (id: string) => {
    set({ loading: true, error: null });
    try {
      const response = await fetch(`${BACKEND_URL}/api/assignments/${id}`);
      if (!response.ok) throw new Error('Failed to fetch assignment details');
      const data = await response.json();
      set({ currentAssignment: data, loading: false });
      return data;
    } catch (err: unknown) {
      const msg = (err instanceof Error) ? err.message : String(err);
      set({ error: msg || 'Failed to fetch assignment details', loading: false });
      return null;
    }
  },

  createAssignment: async (formData) => {
    set({ loading: true, error: null, isGenerating: true, generatingProgress: 0, progressText: 'Submitting parameters...' });
    try {
      const response = await fetch(`${BACKEND_URL}/api/assignments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create assignment');
      }

      const created = await response.json();
      set({ 
        loading: false, 
        activeGeneratedId: created._id,
        progressText: 'Queued in BullMQ worker...'
      });
      return created;
    } catch (err: unknown) {
      const msg = (err instanceof Error) ? err.message : String(err);
      set({ error: msg || 'Failed to create assignment', loading: false, isGenerating: false });
      return null;
    }
  },

  regenerateAssignment: async (id: string) => {
    set({ loading: true, error: null, isGenerating: true, generatingProgress: 0, progressText: 'Re-submitting to generation queue...' });
    try {
      const response = await fetch(`${BACKEND_URL}/api/assignments/${id}/regenerate`, {
        method: 'POST'
      });
      if (!response.ok) throw new Error('Failed to trigger regeneration');
      const updated = await response.json();
      set({ 
        currentAssignment: updated, 
        loading: false, 
        activeGeneratedId: id,
        progressText: 'Re-queued in worker queue...'
      });
    } catch (err: unknown) {
      const msg = (err instanceof Error) ? err.message : String(err);
      set({ error: msg || 'Failed to trigger regeneration', loading: false, isGenerating: false });
    }
  },

  deleteAssignment: async (id: string) => {
    set({ loading: true, error: null });
    try {
      const response = await fetch(`${BACKEND_URL}/api/assignments/${id}`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error('Failed to delete assignment');
      
      // Update local state
      set(state => ({
        assignments: state.assignments.filter(a => a._id !== id),
        loading: false
      }));
    } catch (err: unknown) {
      const msg = (err instanceof Error) ? err.message : String(err);
      set({ error: msg || 'Failed to delete assignment', loading: false });
    }
  },

  connectSocket: (assignmentId: string, onCompleted?: (id: string) => void) => {
    // If socket exists, clean up
    if (socket) {
      socket.disconnect();
    }

    console.log(`🔌 Establishing WebSocket to ${BACKEND_URL} for Assignment ${assignmentId}`);
    socket = io(BACKEND_URL);

    socket.on('connect', () => {
      console.log(`🔌 WebSocket client connected with ID: ${socket?.id}`);
      socket?.emit('join_assignment', assignmentId);
    });

    // Listen for progress ticks
    socket.on('generation_progress', (data) => {
      console.log('📡 WebSocket Progress Update:', data);
      if (data.assignmentId === assignmentId) {
        set({
          generatingProgress: data.progress,
          progressText: data.progressText
        });
      }
    });

    // Listen for completion
    socket.on('generation_completed', (data) => {
      console.log('📡 WebSocket Progress Complete:', data);
      if (data.assignmentId === assignmentId) {
        set({
          generatingProgress: 100,
          progressText: 'Paper Generated!',
          isGenerating: false,
          currentAssignment: {
            ...get().currentAssignment,
            status: 'completed',
            progress: 100,
            progressText: data.progressText,
            generatedPaper: data.generatedPaper
          } as IAssignment
        });

        // Trigger redirect callback if provided
        if (onCompleted) {
          onCompleted(assignmentId);
        }
      }
    });

    // Listen for failure
    socket.on('generation_failed', (data) => {
      console.log('📡 WebSocket Progress Failed:', data);
      if (data.assignmentId === assignmentId) {
        set({
          progressText: data.progressText || 'Failed to generate question paper.',
          isGenerating: false,
          error: data.progressText
        });
      }
    });
  },

  disconnectSocket: () => {
    if (socket) {
      console.log('🔌 Disconnecting WebSocket...');
      socket.disconnect();
      socket = null;
    }
  }
}));
