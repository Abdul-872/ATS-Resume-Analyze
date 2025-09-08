    import { create } from "zustand";

    // =======================
    // 🔹 GLOBAL TYPES
    // =======================
    declare global {
        interface Window {
            puter: PuterAPI;
        }
    }

    // Puter API Types
    interface PuterAPI {
        auth: {
            getUser: () => Promise<PuterUser>;
            isSignedIn: () => Promise<boolean>;
            signIn: () => Promise<void>;
            signOut: () => Promise<void>;
        };
        fs: {
            write: (path: string, data: string | File | Blob) => Promise<File | undefined>;
            read: (path: string) => Promise<Blob>;
            upload: (file: File[] | Blob[]) => Promise<FSItem>;
            delete: (path: string) => Promise<void>;
            readdir: (path: string) => Promise<FSItem[] | undefined>;
        };
        ai: {
            chat: (
                prompt: string | ChatMessage[],
                imageURL?: string | PuterChatOptions,
                testMode?: boolean,
                options?: PuterChatOptions
            ) => Promise<AIResponse>;
            img2txt: (image: string | File | Blob, testMode?: boolean) => Promise<string>;
        };
        kv: {
            get: (key: string) => Promise<string | null>;
            set: (key: string, value: string) => Promise<boolean>;
            delete: (key: string) => Promise<boolean>;
            list: (pattern: string, returnValues?: boolean) => Promise<string[]>;
            flush: () => Promise<boolean>;
        };
    }

    // Dummy Types (define properly as per your project)
    interface PuterUser {
        id: string;
        name: string;
        email?: string;
    }
    interface FSItem {
        name: string;
        path: string;
        isDir: boolean;
    }
    interface ChatMessage {
        role: "user" | "assistant";
        content: any;
    }
    interface PuterChatOptions {
        model?: string;
        temperature?: number;
    }
    interface AIResponse {
        output?: string;
        [key: string]: any;
    }
    interface KVItem {
        key: string;
        value: string;
    }

    // =======================
    // 🔹 STORE INTERFACE
    // =======================
    interface PuterStore {
        isLoading: boolean;
        error: string | null;
        puterReady: boolean;
        auth: {
            user: PuterUser | null;
            isAuthenticated: boolean;
            signIn: () => Promise<void>;
            signOut: () => Promise<void>;
            refreshUser: () => Promise<void>;
            checkAuthStatus: () => Promise<boolean>;
            getUser: () => PuterUser | null;
        };
        fs: {
            write: (path: string, data: string | File | Blob) => Promise<File | undefined>;
            read: (path: string) => Promise<Blob | undefined>;
            upload: (file: File[] | Blob[]) => Promise<FSItem | undefined>;
            delete: (path: string) => Promise<void>;
            readDir: (path: string) => Promise<FSItem[] | undefined>;
        };
        ai: {
            chat: (
                prompt: string | ChatMessage[],
                imageURL?: string | PuterChatOptions,
                testMode?: boolean,
                options?: PuterChatOptions
            ) => Promise<AIResponse | undefined>;
            feedback: (path: string, message: string) => Promise<AIResponse | undefined>;
            img2txt: (image: string | File | Blob, testMode?: boolean) => Promise<string | undefined>;
        };
        kv: {
            get: (key: string) => Promise<string | null | undefined>;
            set: (key: string, value: string) => Promise<boolean | undefined>;
            delete: (key: string) => Promise<boolean | undefined>;
            list: (pattern: string, returnValues?: boolean) => Promise<string[] | KVItem[] | undefined>;
            flush: () => Promise<boolean | undefined>;
        };
        init: () => void;
        clearError: () => void;
    }

    // =======================
    // 🔹 HELPER
    // =======================
    const getPuter = (): PuterAPI | null =>
        typeof window !== "undefined" && window.puter ? window.puter : null;

    // =======================
    // 🔹 ZUSTAND STORE
    // =======================
    export const usePuterStore = create<PuterStore>((set, get) => {
        const setError = (msg: string) => {
            set({
                error: msg,
                isLoading: false,
                auth: {
                    ...get().auth,
                    user: null,
                    isAuthenticated: false,
                    getUser: () => null,
                },
            });
        };

        const checkAuthStatus = async (): Promise<boolean> => {
            const puter = getPuter();
            if (!puter) {
                setError("Puter.js not available");
                return false;
            }
            set({ isLoading: true, error: null });
            try {
                const isSignedIn = await puter.auth.isSignedIn();
                if (isSignedIn) {
                    const user = await puter.auth.getUser();
                    set({
                        auth: { ...get().auth, user, isAuthenticated: true, getUser: () => user },
                        isLoading: false,
                    });
                    return true;
                }
                set({ auth: { ...get().auth, user: null, isAuthenticated: false, getUser: () => null }, isLoading: false });
                return false;
            } catch (err) {
                setError(err instanceof Error ? err.message : "Failed to check auth status");
                return false;
            }
        };

        const signIn = async () => {
            const puter = getPuter();
            if (!puter) return setError("Puter.js not available");
            set({ isLoading: true, error: null });
            try {
                await puter.auth.signIn();
                await checkAuthStatus();
            } catch (err) {
                setError(err instanceof Error ? err.message : "Sign in failed");
            }
        };

        const signOut = async () => {
            const puter = getPuter();
            if (!puter) return setError("Puter.js not available");
            set({ isLoading: true, error: null });
            try {
                await puter.auth.signOut();
                set({ auth: { ...get().auth, user: null, isAuthenticated: false, getUser: () => null }, isLoading: false });
            } catch (err) {
                setError(err instanceof Error ? err.message : "Sign out failed");
            }
        };

        const refreshUser = async () => {
            const puter = getPuter();
            if (!puter) return setError("Puter.js not available");
            set({ isLoading: true, error: null });
            try {
                const user = await puter.auth.getUser();
                set({ auth: { ...get().auth, user, isAuthenticated: true, getUser: () => user }, isLoading: false });
            } catch (err) {
                setError(err instanceof Error ? err.message : "Failed to refresh user");
            }
        };

        // FS Helpers
        const write = async (path: string, data: string | File | Blob) => getPuter()?.fs.write(path, data);
        const readDir = async (path: string) => getPuter()?.fs.readdir(path);
        const readFile = async (path: string) => getPuter()?.fs.read(path);
        const upload = async (files: File[] | Blob[]) => getPuter()?.fs.upload(files);
        const deleteFile = async (path: string) => getPuter()?.fs.delete(path);

        // AI Helpers
        const chat = async (prompt: string | ChatMessage[], imageURL?: string | PuterChatOptions, testMode?: boolean, options?: PuterChatOptions) => getPuter()?.ai.chat(prompt, imageURL, testMode, options);
        const feedback = async (path: string, message: string) =>
            getPuter()?.ai.chat([
                { role: "user", content: [{ type: "file", puter_path: path }, { type: "text", text: message }] },
            ], { model: "claude-3-7-sonnet" });
        const img2txt = async (image: string | File | Blob, testMode?: boolean) => getPuter()?.ai.img2txt(image, testMode);

        // KV Helpers
        const getKV = async (key: string) => getPuter()?.kv.get(key);
        const setKV = async (key: string, value: string) => getPuter()?.kv.set(key, value);
        const deleteKV = async (key: string) => getPuter()?.kv.delete(key);
        const listKV = async (pattern: string, returnValues = false) => getPuter()?.kv.list(pattern, returnValues);
        const flushKV = async () => getPuter()?.kv.flush();

        // INIT
        const init = () => {
            if (getPuter()) {
                set({ puterReady: true });
                checkAuthStatus();
                return;
            }
            const interval = setInterval(() => {
                if (getPuter()) {
                    clearInterval(interval);
                    set({ puterReady: true });
                    checkAuthStatus();
                }
            }, 100);
            setTimeout(() => {
                clearInterval(interval);
                if (!getPuter()) setError("Puter.js failed to load within 10 seconds");
            }, 10000);
        };

        return {
            isLoading: true,
            error: null,
            puterReady: false,
            auth: { user: null, isAuthenticated: false, signIn, signOut, refreshUser, checkAuthStatus, getUser: () => get().auth.user },
            fs: { write, read: readFile, readDir, upload, delete: deleteFile },
            ai: { chat, feedback, img2txt },
            kv: { get: getKV, set: setKV, delete: deleteKV, list: listKV, flush: flushKV },
            init,
            clearError: () => set({ error: null }),
        };
    });
