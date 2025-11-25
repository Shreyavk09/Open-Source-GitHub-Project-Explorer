import React, { useReducer, useCallback, useRef, useEffect } from 'react';
import { 
  Search, Star, GitFork, AlertCircle, BookOpen, 
  Calendar, ExternalLink, Bookmark, FileText, 
  TrendingUp, BarChart2, X, Loader, Filter,
  Github, Database, BarChart3, Check, RefreshCw,
  Terminal, Cpu, Zap, Globe, Hash, Coffee, Layers
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged,
  signInWithCustomToken
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  deleteDoc, 
  collection, 
  onSnapshot,
  query
} from 'firebase/firestore';

const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

const initialState = {
  user: null,
  repos: [],
  bookmarks: new Map(), 
  notes: new Map(),     
  filters: {
    query: "react",
    sort: "stars",
    language: "",
    view: "discover"
  },
  ui: {
    loading: false,
    error: null,
    selectedRepo: null,
    modalOpen: false,
    noteText: "",
    syncing: false
  }
};

function appReducer(state, action) {
  switch (action.type) {
    case 'SET_USER':
      return { ...state, user: action.payload };
    case 'SET_REPOS':
      return { ...state, repos: action.payload };
    case 'SET_BOOKMARKS':
      return { ...state, bookmarks: action.payload };
    case 'SET_NOTES':
      return { ...state, notes: action.payload };
    case 'UPDATE_FILTERS':
      return { ...state, filters: { ...state.filters, ...action.payload }};
    case 'SET_LOADING':
      return { ...state, ui: { ...state.ui, loading: action.payload }};
    case 'SET_SYNCING':
      return { ...state, ui: { ...state.ui, syncing: action.payload }};
    case 'SET_ERROR':
      return { ...state, ui: { ...state.ui, error: action.payload }};
    case 'OPEN_MODAL':
      return {
        ...state,
        ui: {
          ...state.ui,
          modalOpen: true,
          selectedRepo: action.repo,
          noteText: state.notes.get(String(action.repo.id))?.content || ""
        }
      };
    case 'CLOSE_MODAL':
      return {
        ...state,
        ui: {
          ...state.ui,
          modalOpen: false,
          selectedRepo: null,
          noteText: ""
        }
      };
    case 'UPDATE_NOTE':
      return { ...state, ui: { ...state.ui, noteText: action.payload }};
    default:
      return state;
  }
}

const useGitHubAPI = () => {
  const fetchRepositories = useCallback(async (filters) => {
    const { query, sort, language } = filters;
    if (!query) return [];
    let searchQuery = query;
    if (language) searchQuery += ` language:${language}`;
    const response = await fetch(
      `https://api.github.com/search/repositories?q=${encodeURIComponent(searchQuery)}&sort=${sort}&order=desc&per_page=12`
    );
    if (!response.ok) {
      if (response.status === 403) {
        throw new Error("Whoa there! Rate limit hit.");
      }
      throw new Error("Failed to grab the data.");
    }
    const data = await response.json();
    return data.items || [];
  }, []);
  return { fetchRepositories };
};

const BrutalistSidebar = ({ view, bookmarksCount, onViewChange }) => (
  <aside className="fixed left-0 top-0 h-full w-20 md:w-72 bg-yellow-300 border-r-4 border-black z-40 flex flex-col">
    <div className="p-6 border-b-4 border-black bg-white">
      <div className="flex items-center gap-3">
        <div className="bg-black text-white p-2">
          <Terminal size={28} strokeWidth={2.5} />
        </div>
        <span className="hidden md:block font-black text-2xl italic">
          GIT_POP
        </span>
      </div>
    </div>

    <nav className="flex-1 p-6 flex flex-col gap-4">
      <button 
        onClick={() => onViewChange('discover')}
        className={`flex items-center gap-4 px-4 py-4 font-bold text-lg border-2 border-black ${view === 'discover' ? 'bg-blue-400' : 'bg-white'}`}
      >
        <Globe size={24} strokeWidth={2.5} />
        <span className="hidden md:block">Discover</span>
      </button>

      <button 
        onClick={() => onViewChange('bookmarks')}
        className={`relative flex items-center gap-4 px-4 py-4 font-bold text-lg border-2 border-black ${view === 'bookmarks' ? 'bg-pink-400' : 'bg-white'}`}
      >
        <Bookmark size={24} strokeWidth={2.5} />
        <span className="hidden md:block">Stash</span>
        {bookmarksCount > 0 && (
          <span className="absolute -top-2 -right-2 w-8 h-8 flex items-center justify-center bg-black text-white font-bold border-2 border-white rounded-full">
            {bookmarksCount}
          </span>
        )}
      </button>
    </nav>
  </aside>
);

const BrutalistBadge = ({ icon: Icon, value, label }) => (
  <div className="flex items-center gap-2 px-3 py-2 border-2 border-black bg-white">
    <Icon className="w-4 h-4" strokeWidth={2.5} />
    <span className="font-bold font-mono">{value}</span>
    {label && <span className="text-[10px] font-black">{label}</span>}
  </div>
);

const BrutalistCard = ({ repository, isBookmarked, onBookmarkToggle, onDetailsOpen }) => (
  <article 
    onClick={() => onDetailsOpen(repository)}
    className="bg-white border-4 border-black p-5 cursor-pointer"
  >
    <header className="flex justify-between items-start mb-4">
      <div className="flex items-center gap-4">
        <img 
          src={repository.owner.avatar_url}
          className="w-12 h-12 border-2 border-black"
        />
        <div>
          <h3 className="font-black text-xl">
            {repository.name}
          </h3>
          <p className="text-xs font-bold">{repository.owner.login}</p>
        </div>
      </div>
      <button 
        onClick={(e) => { e.stopPropagation(); onBookmarkToggle(repository); }}
        className={`p-2 border-2 border-black ${isBookmarked ? 'bg-pink-500 text-white' : 'bg-gray-100'}`}
      >
        <Bookmark size={20} strokeWidth={2.5} className={isBookmarked ? "fill-current" : ""} />
      </button>
    </header>

    <p className="text-black font-medium text-sm mb-6">
      {repository.description || "No description provided."}
    </p>
  </article>
);

const PopModal = ({ isOpen, repository, noteText, onClose, onNoteChange, onNoteSave, isSyncing }) => {
  if (!isOpen || !repository) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-yellow-300/80" onClick={onClose}>
      <div 
        className="bg-white border-4 border-black w-full max-w-3xl"
        onClick={e => e.stopPropagation()}
      >
        <header className="bg-white border-b-4 border-black px-6 py-4 flex justify-between items-center z-10">
          <button 
            className="p-2 bg-red-500 text-white border-2 border-black"
            onClick={onClose}
          >
            <X size={28} strokeWidth={3} />
          </button>
        </header>

        <div className="p-8 space-y-8">
          <textarea
            value={noteText}
            onChange={(e) => onNoteChange(e.target.value)}
            className="w-full h-40 p-4 bg-gray-50 border-4 border-black"
          />
          <button 
            onClick={onNoteSave} 
            className="bg-green-400 text-black border-2 border-black px-8 py-3 font-black"
          >
            SAVE IT
          </button>
        </div>
      </div>
    </div>
  );
};

export default function GitHubExplorer() {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const { fetchRepositories } = useGitHubAPI();
  const searchTimeoutRef = useRef();
  const { user, repos, bookmarks, notes, filters, ui } = state;

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        dispatch({ type: 'SET_ERROR', payload: "LOGIN FAILED" });
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (u) => dispatch({ type: 'SET_USER', payload: u }));
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    const bookmarksRef = collection(db, 'artifacts', appId, 'users', user.uid, 'bookmarks');
    const unsubBookmarks = onSnapshot(bookmarksRef, (snapshot) => {
      const newBookmarks = new Map();
      snapshot.forEach(doc => newBookmarks.set(doc.id, doc.data()));
      dispatch({ type: 'SET_BOOKMARKS', payload: newBookmarks });
    });

    const notesRef = collection(db, 'artifacts', appId, 'users', user.uid, 'notes');
    const unsubNotes = onSnapshot(notesRef, (snapshot) => {
      const newNotes = new Map();
      snapshot.forEach(doc => newNotes.set(doc.id, doc.data()));
      dispatch({ type: 'SET_NOTES', payload: newNotes });
    });

    return () => { unsubBookmarks(); unsubNotes(); };
  }, [user]);

  const handleSearch = useCallback(async () => {
    if (filters.view !== 'discover') return;
    dispatch({ type: 'SET_LOADING', payload: true });
    dispatch({ type: 'SET_ERROR', payload: null });
    try {
      const repositories = await fetchRepositories(filters);
      dispatch({ type: 'SET_REPOS', payload: repositories });
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, [filters, fetchRepositories]);

  const handleBookmarkToggle = useCallback(async (repo) => {
    if (!user) return;
    const repoId = String(repo.id);
    const isBookmarked = bookmarks.has(repoId);
    const docRef = doc(db, 'artifacts', appId, 'users', user.uid, 'bookmarks', repoId);
    try {
      if (isBookmarked) await deleteDoc(docRef);
      else await setDoc(docRef, repo);
    } catch {
      dispatch({ type: 'SET_ERROR', payload: "SAVE FAILED" });
    }
  }, [user, bookmarks]);

  const handleNoteSave = useCallback(async () => {
    if (!user || !ui.selectedRepo) return;
    const repoId = String(ui.selectedRepo.id);
    const docRef = doc(db, 'artifacts', appId, 'users', user.uid, 'notes', repoId);
    dispatch({ type: 'SET_SYNCING', payload: true });
    try {
      await setDoc(docRef, { content: ui.noteText, updatedAt: new Date().toISOString() });
      setTimeout(() => dispatch({ type: 'SET_SYNCING', payload: false }), 500);
    } catch {
      dispatch({ type: 'SET_SYNCING', payload: false });
      dispatch({ type: 'SET_ERROR', payload: "NOTE SAVE FAILED" });
    }
  }, [user, ui.selectedRepo, ui.noteText]);

  useEffect(() => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    if (filters.view === 'discover') searchTimeoutRef.current = setTimeout(handleSearch, 600);
    return () => clearTimeout(searchTimeoutRef.current);
  }, [filters, handleSearch]);

  const displayedRepos = filters.view === 'bookmarks' ? Array.from(bookmarks.values()) : repos;

  return (
    <div className="flex h-screen bg-yellow-50 font-sans overflow-hidden">
      <BrutalistSidebar 
        view={filters.view} 
        bookmarksCount={bookmarks.size} 
        onViewChange={(view) => dispatch({ type: 'UPDATE_FILTERS', payload: { view } })} 
      />

      <div className="flex-1 flex flex-col ml-20 md:ml-72 h-full overflow-hidden relative">
        <div className="relative z-10 flex flex-col h-full">
          {filters.view === 'discover' && (
            <div className="p-6">
              <input 
                value={filters.query}
                onChange={(e) => dispatch({ type: 'UPDATE_FILTERS', payload: { query: e.target.value } })}
                className="border-4 border-black"
              />
            </div>
          )}

          <main className="flex-1 overflow-y-auto p-6 md:p-8">
            {ui.loading ? (
              <Loader className="animate-spin" />
            ) : (
              <div className="grid gap-8">
                {displayedRepos.map(repo => (
                  <BrutalistCard
                    key={repo.id}
                    repository={repo}
                    isBookmarked={bookmarks.has(String(repo.id))}
                    onBookmarkToggle={handleBookmarkToggle}
                    onDetailsOpen={(r) => dispatch({ type: 'OPEN_MODAL', repo: r })}
                  />
                ))}
              </div>
            )}
          </main>
        </div>
      </div>

      <PopModal
        isOpen={ui.modalOpen}
        repository={ui.selectedRepo}
        noteText={ui.noteText}
        isSyncing={ui.syncing}
        onClose={() => dispatch({ type: 'CLOSE_MODAL' })}
        onNoteChange={(text) => dispatch({ type: 'UPDATE_NOTE', payload: text })}
        onNoteSave={handleNoteSave}
      />
    </div>
  );
}
