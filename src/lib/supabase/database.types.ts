export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  nlm: {
    Tables: {
      notebooks: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      documents: {
        Row: {
          id: string;
          notebook_id: string;
          name: string;
          mime_type: string;
          storage_path: string;
          status: "pending" | "processing" | "ready" | "failed";
          summary: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          notebook_id: string;
          name: string;
          mime_type: string;
          storage_path: string;
          status?: "pending" | "processing" | "ready" | "failed";
          summary?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          notebook_id?: string;
          name?: string;
          mime_type?: string;
          storage_path?: string;
          status?: "pending" | "processing" | "ready" | "failed";
          summary?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      document_chunks: {
        Row: {
          id: string;
          document_id: string;
          content: string;
          embedding: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          document_id: string;
          content: string;
          embedding?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          document_id?: string;
          content?: string;
          embedding?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      chat_threads: {
        Row: {
          id: string;
          notebook_id: string;
          title: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          notebook_id: string;
          title?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          notebook_id?: string;
          title?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      chat_messages: {
        Row: {
          id: string;
          thread_id: string;
          role: "user" | "assistant" | "system";
          content: string;
          citations: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          thread_id: string;
          role: "user" | "assistant" | "system";
          content: string;
          citations?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          thread_id?: string;
          role?: "user" | "assistant" | "system";
          content?: string;
          citations?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      artifacts: {
        Row: {
          id: string;
          notebook_id: string;
          type: "summary" | "mindmap" | "quiz" | "flashcards" | "report";
          status: "pending" | "processing" | "ready" | "failed";
          payload: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          notebook_id: string;
          type: "summary" | "mindmap" | "quiz" | "flashcards" | "report";
          status?: "pending" | "processing" | "ready" | "failed";
          payload?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          notebook_id?: string;
          type?: "summary" | "mindmap" | "quiz" | "flashcards" | "report";
          status?: "pending" | "processing" | "ready" | "failed";
          payload?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      match_document_chunks: {
        Args: {
          query_embedding: string;
          p_notebook_id: string;
          match_count?: number;
          match_threshold?: number;
        };
        Returns: {
          id: string;
          document_id: string;
          content: string;
          metadata: Json;
          document_name: string;
          similarity: number;
        }[];
      };
    };
    Enums: {
      artifact_type: "summary" | "mindmap" | "quiz" | "flashcards" | "report";
      document_status: "pending" | "processing" | "ready" | "failed";
      job_status: "pending" | "processing" | "ready" | "failed";
    };
    CompositeTypes: Record<string, never>;
  };
};

export type Notebook = Database["nlm"]["Tables"]["notebooks"]["Row"];
export type ChatThread = Database["nlm"]["Tables"]["chat_threads"]["Row"];
export type ChatMessage = Database["nlm"]["Tables"]["chat_messages"]["Row"];
