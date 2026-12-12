import React, { useEffect, useState } from 'react';

// SHA-256 digest of the authorized personal access code
const ACCESS_CODE_HASH = '7a287ad1685dbb86e46284be4680412ea17a860c46f4c690079946d73901d668';

const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256Fallback(message) {
    const bytes = new TextEncoder().encode(message);
    const bitLen = bytes.length * 8;
    const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
    const padded = new Uint8Array(paddedLen);
    padded.set(bytes);
    padded[bytes.length] = 0x80;
    const view = new DataView(padded.buffer);
    view.setUint32(paddedLen - 4, bitLen >>> 0, false);
    view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);

    const h = new Uint32Array([
        0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
        0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
    ]);
    const w = new Uint32Array(64);
    const rotr = (n, x) => (x >>> n) | (x << (32 - n));

    for (let offset = 0; offset < paddedLen; offset += 64) {
        for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
        for (let i = 16; i < 64; i++) {
            const s0 = rotr(7, w[i - 15]) ^ rotr(18, w[i - 15]) ^ (w[i - 15] >>> 3);
            const s1 = rotr(17, w[i - 2]) ^ rotr(19, w[i - 2]) ^ (w[i - 2] >>> 10);
            w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
        }
        let [a, b, c, d, e, f, g, hh] = h;
        for (let i = 0; i < 64; i++) {
            const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
            const ch = (e & f) ^ (~e & g);
            const temp1 = (hh + S1 + ch + K[i] + w[i]) >>> 0;
            const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
            const maj = (a & b) ^ (a & c) ^ (b & c);
            const temp2 = (S0 + maj) >>> 0;
            hh = g; g = f; f = e; e = (d + temp1) >>> 0;
            d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
        }
        h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0;
        h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
        h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0;
        h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
    }

    return Array.from(h).map(v => v.toString(16).padStart(8, '0')).join('');
}

async function sha256Hex(message) {
    if (window.crypto?.subtle) {
        const encoded = new TextEncoder().encode(message);
        const digest = await window.crypto.subtle.digest('SHA-256', encoded);
        return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    return sha256Fallback(message);
}

function loadStoredList(key) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

function saveStoredList(key, items) {
    try {
        localStorage.setItem(key, JSON.stringify(items));
        return true;
    } catch {
        return false;
    }
}

export function PersonalSpaceGateModal({ isOpen, onClose, onAuthenticated }) {
    const [code, setCode] = useState('');
    const [showCode, setShowCode] = useState(false);
    const [error, setError] = useState('');
    const [checking, setChecking] = useState(false);
    const [shake, setShake] = useState(false);

    useEffect(() => {
        if (!isOpen) {
            setCode('');
            setError('');
            setShowCode(false);
            return;
        }
        const handleKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!code.trim() || checking) return;
        setChecking(true);
        setError('');
        try {
            const hash = await sha256Hex(code.trim());
            if (hash === ACCESS_CODE_HASH) {
                setCode('');
                onAuthenticated();
            } else {
                setError('ACCESS DENIED // INVALID AUTHORIZATION CODE');
                setShake(true);
                setTimeout(() => setShake(false), 450);
            }
        } finally {
            setChecking(false);
        }
    };

    return (
        <div className="ps-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="ps-gate-title">
            <div className={`terminal-window ps-gate-modal ${shake ? 'ps-shake' : ''}`} onClick={(e) => e.stopPropagation()}>
                <div className="terminal-header">
                    <div className="terminal-dots">
                        <span className="dot red" onClick={onClose} title="Close" style={{ cursor: 'pointer' }}></span>
                        <span className="dot yellow"></span>
                        <span className="dot green"></span>
                    </div>
                    <div className="terminal-title">augustine@vault: ~/personal-space/auth</div>
                </div>

                <div className="terminal-body ps-gate-body">
                    <div className="terminal-line">
                        <span className="prompt">$&nbsp;</span>
                        <span className="command">sudo open --vault personal_space</span>
                    </div>
                    <div className="ps-gate-badge">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                        </svg>
                        <span>RESTRICTED ZONE // OWNER ONLY</span>
                    </div>

                    <h3 id="ps-gate-title" className="ps-gate-heading">
                        ENTER <span style={{ color: 'var(--accent-cyan)' }}>ACCESS CODE</span>
                    </h3>
                    <p className="ps-gate-desc">
                        This workspace is private to Augustine Joyal Jose. Enter your authorization code to decrypt and enter.
                    </p>

                    <form onSubmit={handleSubmit} className="ps-gate-form">
                        <div className="ps-input-wrap">
                            <span className="ps-input-prefix">&gt;_</span>
                            <input
                                type={showCode ? 'text' : 'password'}
                                value={code}
                                onChange={(e) => { setCode(e.target.value); if (error) setError(''); }}
                                placeholder="Authorization code..."
                                autoFocus
                                autoComplete="off"
                                className="ps-code-input"
                            />
                            <button
                                type="button"
                                className="ps-toggle-vis"
                                onClick={() => setShowCode(v => !v)}
                                title={showCode ? 'Hide code' : 'Show code'}
                            >
                                {showCode ? 'HIDE' : 'SHOW'}
                            </button>
                        </div>

                        {error && <div className="ps-auth-error">{error}</div>}

                        <div className="ps-gate-actions">
                            <button type="button" className="ps-btn-secondary" onClick={onClose}>
                                CANCEL
                            </button>
                            <button type="submit" className="btn-gradient ps-btn-unlock" disabled={checking || !code.trim()}>
                                {checking ? 'VERIFYING...' : 'UNLOCK VAULT'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

const MODULES = [
    { id: 'overview', label: 'Overview', cmd: '~/hub', accent: 'cyan', desc: 'Command center & private workspace stats' },
    { id: 'finance', label: 'Financial Tracker', cmd: '~/finance', accent: 'cyan', desc: 'Money distributions (Accounts & Expenses) + Income/Expense ledger' },
    { id: 'gallery', label: 'Gallery', cmd: '~/gallery', accent: 'purple', desc: 'Private visual archive & personal snapshots' },
    { id: 'notes', label: 'Private Notes', cmd: '~/notes', accent: 'cyan', desc: 'Encrypted-feel journal, thoughts & quick memos' },
    { id: 'goals', label: 'Goals & Habits', cmd: '~/goals', accent: 'purple', desc: 'Personal milestones, focus targets & progress' },
    { id: 'bookmarks', label: 'Vault Links', cmd: '~/links', accent: 'cyan', desc: 'Personal bookmarks & private quick-launch nodes' },
];

function DistributionPanel({
    title,
    subtitle,
    tag,
    accent,
    totalLabel,
    namePlaceholder,
    emptyMessage,
    items,
    onAdd,
    onUpdate,
    onDelete,
    comparisonTotal,
}) {
    const [name, setName] = useState('');
    const [amount, setAmount] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [editName, setEditName] = useState('');
    const [editAmount, setEditAmount] = useState('');

    const total = items.reduce((sum, item) => sum + item.amount, 0);

    const handleSubmit = (e) => {
        e.preventDefault();
        const parsed = parseFloat(amount);
        if (!name.trim() || Number.isNaN(parsed) || parsed < 0) return;
        onAdd(name.trim(), parsed);
        setName('');
        setAmount('');
    };

    const startEdit = (item) => {
        setEditingId(item.id);
        setEditName(item.name);
        setEditAmount(String(item.amount));
    };

    const saveEdit = (id) => {
        const parsed = parseFloat(editAmount);
        if (!editName.trim() || Number.isNaN(parsed) || parsed < 0) return;
        onUpdate(id, editName.trim(), parsed);
        setEditingId(null);
    };

    return (
        <div className={`glass-card ps-dist-panel ${accent === 'purple' ? 'purple-border' : 'cyan-border'}`}>
            <div className="ps-dist-header">
                <div>
                    <span className={`ps-dist-tag ${accent}`}>{tag}</span>
                    <h3 className="ps-dist-title">{title}</h3>
                    <p className="ps-dist-subtitle">{subtitle}</p>
                </div>
                <div className="ps-dist-total-box">
                    <span className="ps-stat-label">{totalLabel}</span>
                    <span className={`ps-dist-total ${accent}`}>₹{total.toLocaleString('en-IN')}</span>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="ps-inline-form ps-dist-form">
                <input
                    type="text"
                    placeholder={namePlaceholder}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="ps-field"
                />
                <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Amount (₹)"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="ps-field ps-field-sm"
                />
                <button type="submit" className="btn-primary">+ ADD</button>
            </form>

            {items.length === 0 ? (
                <p className="ps-empty-state ps-empty-compact">{emptyMessage}</p>
            ) : (
                <div className="ps-dist-list">
                    {items.map((item) => {
                        const pct = total > 0 ? Math.round((item.amount / total) * 100) : 0;
                        const isEditing = editingId === item.id;

                        return (
                            <div key={item.id} className="ps-dist-item">
                                {isEditing ? (
                                    <div className="ps-dist-edit-row">
                                        <input
                                            type="text"
                                            value={editName}
                                            onChange={(e) => setEditName(e.target.value)}
                                            className="ps-field"
                                        />
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={editAmount}
                                            onChange={(e) => setEditAmount(e.target.value)}
                                            className="ps-field ps-field-sm"
                                        />
                                        <button type="button" className="ps-chip active" onClick={() => saveEdit(item.id)}>SAVE</button>
                                        <button type="button" className="ps-chip" onClick={() => setEditingId(null)}>CANCEL</button>
                                    </div>
                                ) : (
                                    <>
                                        <div className="ps-dist-row-top">
                                            <span className="ps-dist-name">{item.name}</span>
                                            <div className="ps-dist-row-right">
                                                <span className="ps-dist-pct">{pct}%</span>
                                                <span className={`ps-dist-amt ${accent}`}>₹{item.amount.toLocaleString('en-IN')}</span>
                                                <button type="button" className="ps-chip" onClick={() => startEdit(item)} title="Edit">EDIT</button>
                                                <button type="button" className="ps-del-btn" onClick={() => onDelete(item.id)} title="Delete">×</button>
                                            </div>
                                        </div>
                                        <div className="ps-dist-bar-track">
                                            <div
                                                className={`ps-dist-bar-fill ${accent}`}
                                                style={{ width: `${pct}%` }}
                                            ></div>
                                        </div>
                                    </>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {typeof comparisonTotal === 'number' && (
                <div className="ps-dist-footer-note">
                    <span>Remaining after allocation (Holdings − Allocated):</span>
                    <strong style={{ color: comparisonTotal - total >= 0 ? '#10b981' : '#f87171' }}>
                        {comparisonTotal - total >= 0 ? '' : '-'}₹{Math.abs(comparisonTotal - total).toLocaleString('en-IN')}
                    </strong>
                </div>
            )}
        </div>
    );
}

export function PersonalSpaceView({ onBack, onLock }) {
    const [activeModule, setActiveModule] = useState('overview');

    // Financial Tracker state: two Money Distributions + Income/Expense Ledger
    const [holdingsDist, setHoldingsDist] = useState(() => loadStoredList('ps_dist_holdings_v1'));
    const [expenseDist, setExpenseDist] = useState(() => loadStoredList('ps_dist_expenses_v1'));
    const [transactions, setTransactions] = useState(() => loadStoredList('ps_finance_v1'));
    const [txDesc, setTxDesc] = useState('');
    const [txAmount, setTxAmount] = useState('');
    const [txType, setTxType] = useState('expense');
    const [txCategory, setTxCategory] = useState('');
    const [txFilter, setTxFilter] = useState('all');
    const [editingTxId, setEditingTxId] = useState(null);
    const [editTxDesc, setEditTxDesc] = useState('');
    const [editTxAmount, setEditTxAmount] = useState('');
    const [editTxType, setEditTxType] = useState('expense');
    const [editTxCategory, setEditTxCategory] = useState('');

    // Gallery state
    const [photos, setPhotos] = useState(() => loadStoredList('ps_gallery_v1'));
    const [photoTitle, setPhotoTitle] = useState('');
    const [photoUrl, setPhotoUrl] = useState('');
    const [photoTag, setPhotoTag] = useState('Personal');
    const [galleryFilter, setGalleryFilter] = useState('All');
    const [previewPhoto, setPreviewPhoto] = useState(null);
    const [storageNotice, setStorageNotice] = useState('');

    // Notes state
    const [notes, setNotes] = useState(() => loadStoredList('ps_notes_v1'));
    const [noteTitle, setNoteTitle] = useState('');
    const [noteBody, setNoteBody] = useState('');

    // Goals state
    const [goals, setGoals] = useState(() => loadStoredList('ps_goals_v1'));
    const [goalTitle, setGoalTitle] = useState('');
    const [goalTag, setGoalTag] = useState('Personal');

    // Vault Links state
    const [links, setLinks] = useState(() => loadStoredList('ps_links_v1'));
    const [linkLabel, setLinkLabel] = useState('');
    const [linkUrl, setLinkUrl] = useState('');

    useEffect(() => { window.scrollTo(0, 0); }, [activeModule]);

    const totalHoldings = holdingsDist.reduce((acc, item) => acc + item.amount, 0);
    const totalAllocated = expenseDist.reduce((acc, item) => acc + item.amount, 0);
    const totalIncome = transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
    const totalExpense = transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
    const netBalance = totalIncome - totalExpense;

    const addHolding = (name, amount) => {
        const next = [...holdingsDist, { id: Date.now(), name, amount }];
        setHoldingsDist(next);
        saveStoredList('ps_dist_holdings_v1', next);
    };

    const updateHolding = (id, name, amount) => {
        const next = holdingsDist.map(item => item.id === id ? { ...item, name, amount } : item);
        setHoldingsDist(next);
        saveStoredList('ps_dist_holdings_v1', next);
    };

    const deleteHolding = (id) => {
        const next = holdingsDist.filter(item => item.id !== id);
        setHoldingsDist(next);
        saveStoredList('ps_dist_holdings_v1', next);
    };

    const addExpenseDist = (name, amount) => {
        const next = [...expenseDist, { id: Date.now(), name, amount }];
        setExpenseDist(next);
        saveStoredList('ps_dist_expenses_v1', next);
    };

    const updateExpenseDist = (id, name, amount) => {
        const next = expenseDist.map(item => item.id === id ? { ...item, name, amount } : item);
        setExpenseDist(next);
        saveStoredList('ps_dist_expenses_v1', next);
    };

    const deleteExpenseDist = (id) => {
        const next = expenseDist.filter(item => item.id !== id);
        setExpenseDist(next);
        saveStoredList('ps_dist_expenses_v1', next);
    };

    const addTransaction = (e) => {
        e.preventDefault();
        const parsed = parseFloat(txAmount);
        if (!txDesc.trim() || Number.isNaN(parsed) || parsed <= 0) return;
        const next = [{
            id: Date.now(),
            desc: txDesc.trim(),
            amount: parsed,
            type: txType,
            category: txCategory.trim() || 'General',
            date: new Date().toISOString().slice(0, 10),
        }, ...transactions];
        setTransactions(next);
        saveStoredList('ps_finance_v1', next);
        setTxDesc('');
        setTxAmount('');
        setTxCategory('');
    };

    const startEditTransaction = (tx) => {
        setEditingTxId(tx.id);
        setEditTxDesc(tx.desc);
        setEditTxAmount(String(tx.amount));
        setEditTxType(tx.type);
        setEditTxCategory(tx.category);
    };

    const saveEditTransaction = (id) => {
        const parsed = parseFloat(editTxAmount);
        if (!editTxDesc.trim() || Number.isNaN(parsed) || parsed <= 0) return;
        const next = transactions.map(t => (
            t.id === id
                ? { ...t, desc: editTxDesc.trim(), amount: parsed, type: editTxType, category: editTxCategory.trim() || 'General' }
                : t
        ));
        setTransactions(next);
        saveStoredList('ps_finance_v1', next);
        setEditingTxId(null);
    };

    const deleteTransaction = (id) => {
        const next = transactions.filter(t => t.id !== id);
        setTransactions(next);
        saveStoredList('ps_finance_v1', next);
    };

    const handleAddPhotoUrl = (e) => {
        e.preventDefault();
        if (!photoUrl.trim()) return;
        const next = [{
            id: Date.now(),
            title: photoTitle.trim() || 'Untitled Snapshot',
            src: photoUrl.trim(),
            tag: photoTag,
            date: new Date().toISOString().slice(0, 10),
        }, ...photos];
        if (!saveStoredList('ps_gallery_v1', next)) {
            setStorageNotice('Storage quota reached. Try using smaller images or external URLs.');
            return;
        }
        setStorageNotice('');
        setPhotos(next);
        setPhotoTitle('');
        setPhotoUrl('');
    };

    const handleFileUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            const next = [{
                id: Date.now(),
                title: photoTitle.trim() || file.name.replace(/\.[^.]+$/, ''),
                src: reader.result,
                tag: photoTag,
                date: new Date().toISOString().slice(0, 10),
            }, ...photos];
            if (!saveStoredList('ps_gallery_v1', next)) {
                setStorageNotice('Browser storage quota exceeded for this image size. Try a smaller image or paste an image URL.');
                return;
            }
            setStorageNotice('');
            setPhotos(next);
            setPhotoTitle('');
        };
        reader.readAsDataURL(file);
        e.target.value = '';
    };

    const deletePhoto = (id) => {
        const next = photos.filter(p => p.id !== id);
        setPhotos(next);
        saveStoredList('ps_gallery_v1', next);
        if (previewPhoto?.id === id) setPreviewPhoto(null);
    };

    const addNote = (e) => {
        e.preventDefault();
        if (!noteTitle.trim() && !noteBody.trim()) return;
        const next = [{
            id: Date.now(),
            title: noteTitle.trim() || 'Untitled Note',
            body: noteBody.trim(),
            pinned: false,
            updatedAt: new Date().toLocaleDateString(),
        }, ...notes];
        setNotes(next);
        saveStoredList('ps_notes_v1', next);
        setNoteTitle('');
        setNoteBody('');
    };

    const togglePinNote = (id) => {
        const next = notes
            .map(n => n.id === id ? { ...n, pinned: !n.pinned } : n)
            .sort((a, b) => Number(b.pinned) - Number(a.pinned));
        setNotes(next);
        saveStoredList('ps_notes_v1', next);
    };

    const deleteNote = (id) => {
        const next = notes.filter(n => n.id !== id);
        setNotes(next);
        saveStoredList('ps_notes_v1', next);
    };

    const addGoal = (e) => {
        e.preventDefault();
        if (!goalTitle.trim()) return;
        const next = [{
            id: Date.now(),
            title: goalTitle.trim(),
            tag: goalTag,
            done: false,
        }, ...goals];
        setGoals(next);
        saveStoredList('ps_goals_v1', next);
        setGoalTitle('');
    };

    const toggleGoal = (id) => {
        const next = goals.map(g => g.id === id ? { ...g, done: !g.done } : g);
        setGoals(next);
        saveStoredList('ps_goals_v1', next);
    };

    const deleteGoal = (id) => {
        const next = goals.filter(g => g.id !== id);
        setGoals(next);
        saveStoredList('ps_goals_v1', next);
    };

    const addVaultLink = (e) => {
        e.preventDefault();
        if (!linkLabel.trim() || !linkUrl.trim()) return;
        const normalizedUrl = /^https?:\/\//i.test(linkUrl.trim()) ? linkUrl.trim() : `https://${linkUrl.trim()}`;
        const next = [{ id: Date.now(), label: linkLabel.trim(), url: normalizedUrl }, ...links];
        setLinks(next);
        saveStoredList('ps_links_v1', next);
        setLinkLabel('');
        setLinkUrl('');
    };

    const deleteVaultLink = (id) => {
        const next = links.filter(l => l.id !== id);
        setLinks(next);
        saveStoredList('ps_links_v1', next);
    };

    const filteredTx = txFilter === 'all' ? transactions : transactions.filter(t => t.type === txFilter);
    const filteredPhotos = galleryFilter === 'All' ? photos : photos.filter(p => p.tag === galleryFilter);
    const completedGoals = goals.filter(g => g.done).length;

    return (
        <div className="app ps-page">
            <nav className="navbar">
                <div className="logo">
                    <span className="logo-text">PERSONAL SPACE // VAULT</span>
                </div>
                <div className="ps-nav-actions">
                    <button className="ps-btn-secondary" onClick={onBack}>
                        ← Portfolio
                    </button>
                    <button className="btn-primary ps-lock-btn" onClick={onLock}>
                        Lock Vault
                    </button>
                </div>
            </nav>

            <main className="ps-container">
                <header className="ps-hero-header">
                    <div className="status-pill">
                        <span className="status-dot"></span>
                        ENCRYPTED SESSION ACTIVE
                    </div>
                    <h1 className="section-title" style={{ marginBottom: '0.6rem', textAlign: 'left' }}>
                        AUGUSTINE&apos;S <span style={{ color: 'var(--accent-cyan)' }}>PERSONAL SPACE.</span>
                    </h1>
                    <p className="ps-subtitle">
                        Private command center for finances, memories, notes, goals, and personal tools. Stored locally in your browser.
                    </p>
                </header>

                <div className="ps-module-tabs" role="tablist">
                    {MODULES.map(mod => (
                        <button
                            key={mod.id}
                            role="tab"
                            aria-selected={activeModule === mod.id}
                            className={`ps-tab-btn ${activeModule === mod.id ? 'active' : ''} ${mod.accent === 'purple' ? 'purple' : 'cyan'}`}
                            onClick={() => setActiveModule(mod.id)}
                        >
                            <span className="ps-tab-cmd">{mod.cmd}</span>
                            <span>{mod.label}</span>
                        </button>
                    ))}
                </div>

                {activeModule === 'overview' && (
                    <section className="ps-overview-section">
                        <div className="ps-stats-row">
                            <div className="glass-card ps-stat-card">
                                <span className="ps-stat-label">TOTAL HOLDINGS</span>
                                <span className="ps-stat-value cyan">₹{totalHoldings.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                                <span className="ps-stat-meta">{holdingsDist.length} accounts/cash • ₹{totalAllocated.toLocaleString('en-IN')} allocated</span>
                            </div>
                            <div className="glass-card ps-stat-card">
                                <span className="ps-stat-label">GALLERY ARCHIVE</span>
                                <span className="ps-stat-value purple">{photos.length}</span>
                                <span className="ps-stat-meta">stored snapshots</span>
                            </div>
                            <div className="glass-card ps-stat-card">
                                <span className="ps-stat-label">PRIVATE NOTES</span>
                                <span className="ps-stat-value cyan">{notes.length}</span>
                                <span className="ps-stat-meta">{notes.filter(n => n.pinned).length} pinned</span>
                            </div>
                            <div className="glass-card ps-stat-card">
                                <span className="ps-stat-label">GOALS PROGRESS</span>
                                <span className="ps-stat-value purple">{completedGoals}/{goals.length}</span>
                                <span className="ps-stat-meta">milestones completed</span>
                            </div>
                        </div>

                        <div className="ps-hub-grid">
                            {MODULES.filter(m => m.id !== 'overview').map(mod => (
                                <button
                                    key={mod.id}
                                    className={`glass-card ps-hub-card ${mod.accent === 'purple' ? 'purple-border' : 'cyan-border'}`}
                                    onClick={() => setActiveModule(mod.id)}
                                >
                                    <div className="ps-hub-top">
                                        <span className="ps-hub-cmd">{mod.cmd}</span>
                                        <span className="ps-hub-arrow">↗</span>
                                    </div>
                                    <h3>{mod.label}</h3>
                                    <p>{mod.desc}</p>
                                </button>
                            ))}
                        </div>
                    </section>
                )}

                {activeModule === 'finance' && (
                    <section className="terminal-window ps-module-window">
                        <div className="terminal-header">
                            <div className="terminal-dots">
                                <span className="dot red"></span>
                                <span className="dot yellow"></span>
                                <span className="dot green"></span>
                            </div>
                            <div className="terminal-title">augustine@vault: ~/finance — distributions &amp; ledger</div>
                        </div>
                        <div className="terminal-body ps-module-body">
                            <div className="ps-stats-row">
                                <div className="glass-card ps-stat-card">
                                    <span className="ps-stat-label">DIST 1 // TOTAL HOLDINGS</span>
                                    <span className="ps-stat-value cyan">₹{totalHoldings.toLocaleString('en-IN')}</span>
                                    <span className="ps-stat-meta">{holdingsDist.length} money sources</span>
                                </div>
                                <div className="glass-card ps-stat-card">
                                    <span className="ps-stat-label">DIST 2 // EXPENSE SPLIT</span>
                                    <span className="ps-stat-value purple">₹{totalAllocated.toLocaleString('en-IN')}</span>
                                    <span className="ps-stat-meta">{expenseDist.length} divided categories</span>
                                </div>
                                <div className="glass-card ps-stat-card">
                                    <span className="ps-stat-label">LEDGER INCOME</span>
                                    <span className="ps-stat-value green">+₹{totalIncome.toLocaleString('en-IN')}</span>
                                </div>
                                <div className="glass-card ps-stat-card">
                                    <span className="ps-stat-label">LEDGER EXPENSES</span>
                                    <span className="ps-stat-value red">-₹{totalExpense.toLocaleString('en-IN')}</span>
                                </div>
                                <div className="glass-card ps-stat-card">
                                    <span className="ps-stat-label">NET LEDGER</span>
                                    <span className="ps-stat-value cyan">₹{netBalance.toLocaleString('en-IN')}</span>
                                </div>
                            </div>

                            <div className="ps-dist-grid">
                                <DistributionPanel
                                    title="Account & Cash Holdings"
                                    subtitle="Track where your money is kept (e.g., Bank Account, Cash in Hand, UPI, Savings)."
                                    tag="MONEY DISTRIBUTION 01"
                                    accent="cyan"
                                    totalLabel="TOTAL HELD"
                                    namePlaceholder="Source (e.g., Bank Account, Cash)"
                                    emptyMessage="$ ls ./holdings — no accounts or cash added yet."
                                    items={holdingsDist}
                                    onAdd={addHolding}
                                    onUpdate={updateHolding}
                                    onDelete={deleteHolding}
                                />
                                <DistributionPanel
                                    title="Expense Division"
                                    subtitle="Divide your planned expenses manually (e.g., Petrol - 10000, Food - 1000, Rent - 100000)."
                                    tag="MONEY DISTRIBUTION 02"
                                    accent="purple"
                                    totalLabel="TOTAL DIVIDED"
                                    namePlaceholder="Expense item (e.g., Petrol, Food, Rent)"
                                    emptyMessage="$ ls ./expense-division — add items like Petrol, Food, or Rent above."
                                    items={expenseDist}
                                    onAdd={addExpenseDist}
                                    onUpdate={updateExpenseDist}
                                    onDelete={deleteExpenseDist}
                                    comparisonTotal={totalHoldings}
                                />
                            </div>

                            <div className="ps-ledger-divider">
                                <span className="ps-dist-tag cyan">INCOME &amp; EXPENSE LEDGER</span>
                                <h3 className="ps-dist-title">Manual Transaction Log</h3>
                            </div>

                            <form onSubmit={addTransaction} className="ps-inline-form">
                                <input
                                    type="text"
                                    placeholder="Description (e.g., Petrol refill, Freelance payout)"
                                    value={txDesc}
                                    onChange={(e) => setTxDesc(e.target.value)}
                                    className="ps-field"
                                />
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    placeholder="Amount (₹)"
                                    value={txAmount}
                                    onChange={(e) => setTxAmount(e.target.value)}
                                    className="ps-field ps-field-sm"
                                />
                                <select value={txType} onChange={(e) => setTxType(e.target.value)} className="ps-field ps-field-sm">
                                    <option value="expense">Expense</option>
                                    <option value="income">Income</option>
                                </select>
                                <input
                                    type="text"
                                    list="ps-category-suggestions"
                                    placeholder="Category (e.g., Petrol, Food, Rent)"
                                    value={txCategory}
                                    onChange={(e) => setTxCategory(e.target.value)}
                                    className="ps-field ps-field-sm"
                                />
                                <datalist id="ps-category-suggestions">
                                    <option value="Petrol" />
                                    <option value="Food" />
                                    <option value="Rent" />
                                    <option value="Bills" />
                                    <option value="Salary" />
                                    <option value="Freelance" />
                                    <option value="General" />
                                </datalist>
                                <button type="submit" className="btn-primary">+ ADD</button>
                            </form>

                            <div className="ps-filter-bar">
                                {['all', 'income', 'expense'].map(f => (
                                    <button
                                        key={f}
                                        className={`ps-chip ${txFilter === f ? 'active' : ''}`}
                                        onClick={() => setTxFilter(f)}
                                    >
                                        {f.toUpperCase()}
                                    </button>
                                ))}
                            </div>

                            {filteredTx.length === 0 ? (
                                <p className="ps-empty-state">$ ls ./ledger — no transactions logged yet.</p>
                            ) : (
                                <div className="cert-output-container" style={{ overflowX: 'auto' }}>
                                    <table className="cert-table">
                                        <thead>
                                            <tr>
                                                <th>Date</th>
                                                <th>Category</th>
                                                <th>Description</th>
                                                <th>Type</th>
                                                <th>Amount</th>
                                                <th>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredTx.map(tx => (
                                                <tr key={tx.id} className="cert-row">
                                                    <td style={{ color: '#94a3b8' }}>{tx.date}</td>
                                                    {editingTxId === tx.id ? (
                                                        <>
                                                            <td>
                                                                <input
                                                                    type="text"
                                                                    value={editTxCategory}
                                                                    onChange={(e) => setEditTxCategory(e.target.value)}
                                                                    className="ps-table-input"
                                                                />
                                                            </td>
                                                            <td>
                                                                <input
                                                                    type="text"
                                                                    value={editTxDesc}
                                                                    onChange={(e) => setEditTxDesc(e.target.value)}
                                                                    className="ps-table-input"
                                                                />
                                                            </td>
                                                            <td>
                                                                <select
                                                                    value={editTxType}
                                                                    onChange={(e) => setEditTxType(e.target.value)}
                                                                    className="ps-table-input"
                                                                >
                                                                    <option value="expense">Expense</option>
                                                                    <option value="income">Income</option>
                                                                </select>
                                                            </td>
                                                            <td>
                                                                <input
                                                                    type="number"
                                                                    step="0.01"
                                                                    min="0"
                                                                    value={editTxAmount}
                                                                    onChange={(e) => setEditTxAmount(e.target.value)}
                                                                    className="ps-table-input"
                                                                />
                                                            </td>
                                                            <td className="ps-table-actions">
                                                                <button type="button" className="ps-chip active" onClick={() => saveEditTransaction(tx.id)}>SAVE</button>
                                                                <button type="button" className="ps-chip" onClick={() => setEditingTxId(null)}>CANCEL</button>
                                                            </td>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <td style={{ color: 'var(--accent-purple)' }}>[{tx.category}]</td>
                                                            <td style={{ color: '#fff', fontWeight: '600' }}>{tx.desc}</td>
                                                            <td style={{ color: tx.type === 'income' ? '#10b981' : '#f87171' }}>
                                                                {tx.type.toUpperCase()}
                                                            </td>
                                                            <td style={{ color: tx.type === 'income' ? '#10b981' : 'var(--accent-cyan)', fontWeight: '700' }}>
                                                                {tx.type === 'income' ? '+' : '-'}₹{tx.amount.toLocaleString('en-IN')}
                                                            </td>
                                                            <td className="ps-table-actions">
                                                                <button type="button" className="ps-chip" onClick={() => startEditTransaction(tx)}>EDIT</button>
                                                                <button type="button" className="ps-del-btn" onClick={() => deleteTransaction(tx.id)} title="Delete">×</button>
                                                            </td>
                                                        </>
                                                    )}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </section>
                )}

                {activeModule === 'gallery' && (
                    <section className="terminal-window ps-module-window">
                        <div className="terminal-header">
                            <div className="terminal-dots">
                                <span className="dot red"></span>
                                <span className="dot yellow"></span>
                                <span className="dot green"></span>
                            </div>
                            <div className="terminal-title">augustine@vault: ~/gallery — private archive</div>
                        </div>
                        <div className="terminal-body ps-module-body">
                            <form onSubmit={handleAddPhotoUrl} className="ps-inline-form">
                                <input
                                    type="text"
                                    placeholder="Caption / Title"
                                    value={photoTitle}
                                    onChange={(e) => setPhotoTitle(e.target.value)}
                                    className="ps-field"
                                />
                                <input
                                    type="url"
                                    placeholder="Paste image URL (or upload file →)"
                                    value={photoUrl}
                                    onChange={(e) => setPhotoUrl(e.target.value)}
                                    className="ps-field"
                                />
                                <select value={photoTag} onChange={(e) => setPhotoTag(e.target.value)} className="ps-field ps-field-sm">
                                    <option value="Personal">Personal</option>
                                    <option value="Memories">Memories</option>
                                    <option value="Builds">Builds</option>
                                    <option value="Inspiration">Inspiration</option>
                                </select>
                                <button type="submit" className="btn-primary">+ ADD URL</button>
                                <label className="ps-upload-label">
                                    UPLOAD FILE
                                    <input type="file" accept="image/*" onChange={handleFileUpload} hidden />
                                </label>
                            </form>

                            {storageNotice && <div className="ps-auth-error" style={{ marginBottom: '1rem' }}>{storageNotice}</div>}

                            <div className="ps-filter-bar">
                                {['All', 'Personal', 'Memories', 'Builds', 'Inspiration'].map(tag => (
                                    <button
                                        key={tag}
                                        className={`ps-chip ${galleryFilter === tag ? 'active' : ''}`}
                                        onClick={() => setGalleryFilter(tag)}
                                    >
                                        {tag}
                                    </button>
                                ))}
                            </div>

                            {filteredPhotos.length === 0 ? (
                                <p className="ps-empty-state">$ ls ./gallery — archive empty. Upload a photo or add an image URL above.</p>
                            ) : (
                                <div className="ps-gallery-grid">
                                    {filteredPhotos.map(photo => (
                                        <div key={photo.id} className="glass-card ps-gallery-card">
                                            <div className="ps-gallery-thumb" onClick={() => setPreviewPhoto(photo)}>
                                                <img src={photo.src} alt={photo.title} />
                                            </div>
                                            <div className="ps-gallery-meta">
                                                <div>
                                                    <h4>{photo.title}</h4>
                                                    <span>{photo.tag} • {photo.date}</span>
                                                </div>
                                                <button className="ps-del-btn" onClick={() => deletePhoto(photo.id)} title="Remove">×</button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </section>
                )}

                {activeModule === 'notes' && (
                    <section className="terminal-window ps-module-window">
                        <div className="terminal-header">
                            <div className="terminal-dots">
                                <span className="dot red"></span>
                                <span className="dot yellow"></span>
                                <span className="dot green"></span>
                            </div>
                            <div className="terminal-title">augustine@vault: ~/notes — private journal</div>
                        </div>
                        <div className="terminal-body ps-module-body">
                            <form onSubmit={addNote} className="ps-note-form">
                                <input
                                    type="text"
                                    placeholder="Note title..."
                                    value={noteTitle}
                                    onChange={(e) => setNoteTitle(e.target.value)}
                                    className="ps-field"
                                />
                                <textarea
                                    rows="3"
                                    placeholder="Write private thoughts, ideas, or reminders..."
                                    value={noteBody}
                                    onChange={(e) => setNoteBody(e.target.value)}
                                    className="ps-field ps-textarea"
                                />
                                <div>
                                    <button type="submit" className="btn-primary">+ SAVE NOTE</button>
                                </div>
                            </form>

                            {notes.length === 0 ? (
                                <p className="ps-empty-state">$ cat ./notes/* — no private notes yet.</p>
                            ) : (
                                <div className="ps-notes-grid">
                                    {notes.map(note => (
                                        <div key={note.id} className={`glass-card ps-note-card ${note.pinned ? 'pinned' : ''}`}>
                                            <div className="ps-note-top">
                                                <h4>{note.title}</h4>
                                                <div className="ps-note-actions">
                                                    <button className="ps-chip" onClick={() => togglePinNote(note.id)}>
                                                        {note.pinned ? 'PINNED' : 'PIN'}
                                                    </button>
                                                    <button className="ps-del-btn" onClick={() => deleteNote(note.id)} title="Delete">×</button>
                                                </div>
                                            </div>
                                            <p>{note.body}</p>
                                            <span className="ps-note-date">Updated: {note.updatedAt}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </section>
                )}

                {activeModule === 'goals' && (
                    <section className="terminal-window ps-module-window">
                        <div className="terminal-header">
                            <div className="terminal-dots">
                                <span className="dot red"></span>
                                <span className="dot yellow"></span>
                                <span className="dot green"></span>
                            </div>
                            <div className="terminal-title">augustine@vault: ~/goals — personal roadmap</div>
                        </div>
                        <div className="terminal-body ps-module-body">
                            <form onSubmit={addGoal} className="ps-inline-form">
                                <input
                                    type="text"
                                    placeholder="New goal or habit target..."
                                    value={goalTitle}
                                    onChange={(e) => setGoalTitle(e.target.value)}
                                    className="ps-field"
                                />
                                <select value={goalTag} onChange={(e) => setGoalTag(e.target.value)} className="ps-field ps-field-sm">
                                    <option value="Personal">Personal</option>
                                    <option value="Career">Career</option>
                                    <option value="Fitness">Fitness</option>
                                    <option value="Finance">Finance</option>
                                </select>
                                <button type="submit" className="btn-primary">+ ADD GOAL</button>
                            </form>

                            {goals.length === 0 ? (
                                <p className="ps-empty-state">$ cat ./goals.json — no goals added yet.</p>
                            ) : (
                                <div className="ps-goals-list">
                                    {goals.map(goal => (
                                        <div key={goal.id} className={`glass-card ps-goal-item ${goal.done ? 'done' : ''}`}>
                                            <label className="ps-goal-check">
                                                <input type="checkbox" checked={goal.done} onChange={() => toggleGoal(goal.id)} />
                                                <span>{goal.title}</span>
                                            </label>
                                            <div className="ps-goal-right">
                                                <span className="tech-pill">{goal.tag}</span>
                                                <button className="ps-del-btn" onClick={() => deleteGoal(goal.id)} title="Delete">×</button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </section>
                )}

                {activeModule === 'bookmarks' && (
                    <section className="terminal-window ps-module-window">
                        <div className="terminal-header">
                            <div className="terminal-dots">
                                <span className="dot red"></span>
                                <span className="dot yellow"></span>
                                <span className="dot green"></span>
                            </div>
                            <div className="terminal-title">augustine@vault: ~/links — private bookmarks</div>
                        </div>
                        <div className="terminal-body ps-module-body">
                            <form onSubmit={addVaultLink} className="ps-inline-form">
                                <input
                                    type="text"
                                    placeholder="Label (e.g., Private Drive, Cloud Console)"
                                    value={linkLabel}
                                    onChange={(e) => setLinkLabel(e.target.value)}
                                    className="ps-field"
                                />
                                <input
                                    type="text"
                                    placeholder="URL (https://...)"
                                    value={linkUrl}
                                    onChange={(e) => setLinkUrl(e.target.value)}
                                    className="ps-field"
                                />
                                <button type="submit" className="btn-primary">+ SAVE LINK</button>
                            </form>

                            {links.length === 0 ? (
                                <p className="ps-empty-state">$ ls ./links — no private links saved yet.</p>
                            ) : (
                                <div className="ps-links-grid">
                                    {links.map(item => (
                                        <div key={item.id} className="glass-card ps-link-card">
                                            <a href={item.url} target="_blank" rel="noopener noreferrer" className="ps-link-anchor">
                                                <span className="ps-link-name">{item.label}</span>
                                                <span className="ps-link-url">{item.url}</span>
                                            </a>
                                            <button className="ps-del-btn" onClick={() => deleteVaultLink(item.id)} title="Delete">×</button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </section>
                )}
            </main>

            {previewPhoto && (
                <div className="ps-modal-backdrop" onClick={() => setPreviewPhoto(null)}>
                    <div className="ps-lightbox" onClick={(e) => e.stopPropagation()}>
                        <img src={previewPhoto.src} alt={previewPhoto.title} />
                        <div className="ps-lightbox-bar">
                            <span>{previewPhoto.title} ({previewPhoto.tag})</span>
                            <button className="ps-btn-secondary" onClick={() => setPreviewPhoto(null)}>CLOSE</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
