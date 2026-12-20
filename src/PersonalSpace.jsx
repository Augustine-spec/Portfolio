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

const STORAGE_KEYS = {
    holdingsDist: 'ps_dist_holdings_v1',
    expenseDist: 'ps_dist_expenses_v1',
    transactions: 'ps_finance_v1',
    photos: 'ps_gallery_v1',
    notes: 'ps_notes_v1',
    goals: 'ps_goals_v1',
    links: 'ps_links_v1',
};
const CLOUD_MIGRATED_KEY = 'ps_cloud_migrated_v1';

function readLocalVault() {
    return {
        holdingsDist: loadStoredList(STORAGE_KEYS.holdingsDist),
        expenseDist: loadStoredList(STORAGE_KEYS.expenseDist),
        transactions: loadStoredList(STORAGE_KEYS.transactions),
        photos: loadStoredList(STORAGE_KEYS.photos),
        notes: loadStoredList(STORAGE_KEYS.notes),
        goals: loadStoredList(STORAGE_KEYS.goals),
        links: loadStoredList(STORAGE_KEYS.links),
    };
}

function writeLocalVault(vault) {
    let ok = true;
    for (const [field, storageKey] of Object.entries(STORAGE_KEYS)) {
        if (!saveStoredList(storageKey, Array.isArray(vault[field]) ? vault[field] : [])) {
            ok = false;
        }
    }
    return ok;
}

function hasAnyVaultData(vault) {
    return Object.keys(STORAGE_KEYS).some(field => Array.isArray(vault[field]) && vault[field].length > 0);
}

function mergeUniqueById(primary, secondary) {
    const seen = new Set(primary.map(item => item.id));
    const extras = secondary.filter(item => !seen.has(item.id));
    return [...primary, ...extras];
}

function mergeVaultSnapshots(cloud, local) {
    const merged = {};
    for (const field of Object.keys(STORAGE_KEYS)) {
        merged[field] = mergeUniqueById(
            Array.isArray(cloud?.[field]) ? cloud[field] : [],
            Array.isArray(local?.[field]) ? local[field] : [],
        );
    }
    return merged;
}

function compressImageFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Failed to read image file'));
        reader.onload = () => {
            const img = new Image();
            img.onerror = () => resolve(reader.result);
            img.onload = () => {
                const maxDim = 1200;
                const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
                const width = Math.round(img.width * scale);
                const height = Math.round(img.height * scale);
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    resolve(reader.result);
                    return;
                }
                ctx.drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL('image/jpeg', 0.78));
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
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
                const verifiedCode = code.trim();
                setCode('');
                onAuthenticated(verifiedCode);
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

const MONTHS = [
    { num: '01', short: 'JAN', name: 'January' },
    { num: '02', short: 'FEB', name: 'February' },
    { num: '03', short: 'MAR', name: 'March' },
    { num: '04', short: 'APR', name: 'April' },
    { num: '05', short: 'MAY', name: 'May' },
    { num: '06', short: 'JUN', name: 'June' },
    { num: '07', short: 'JUL', name: 'July' },
    { num: '08', short: 'AUG', name: 'August' },
    { num: '09', short: 'SEP', name: 'September' },
    { num: '10', short: 'OCT', name: 'October' },
    { num: '11', short: 'NOV', name: 'November' },
    { num: '12', short: 'DEC', name: 'December' },
];

function getDefaultYearMonth() {
    const now = new Date();
    return {
        year: String(now.getFullYear()),
        month: String(now.getMonth() + 1).padStart(2, '0'),
    };
}

function getTxMonthKey(tx) {
    if (typeof tx.month === 'string' && /^\d{4}-\d{2}$/.test(tx.month)) return tx.month;
    if (typeof tx.date === 'string' && /^\d{4}-\d{2}/.test(tx.date)) return tx.date.slice(0, 7);
    const { year, month } = getDefaultYearMonth();
    return `${year}-${month}`;
}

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
    comparisonLabel,
    sortByAmount = false,
    topBadgeLabel = '',
    headerAction = null,
}) {
    const [name, setName] = useState('');
    const [amount, setAmount] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [editName, setEditName] = useState('');
    const [editAmount, setEditAmount] = useState('');

    const total = items.reduce((sum, item) => sum + item.amount, 0);
    const displayItems = sortByAmount
        ? [...items].sort((a, b) => b.amount - a.amount)
        : items;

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

    const borderClass = accent === 'purple'
        ? 'purple-border'
        : accent === 'green'
            ? 'green-border'
            : accent === 'red'
                ? 'red-border'
                : 'cyan-border';

    return (
        <div className={`glass-card ps-dist-panel ${borderClass}`}>
            <div className="ps-dist-header">
                <div>
                    <span className={`ps-dist-tag ${accent}`}>{tag}</span>
                    <h3 className="ps-dist-title">{title}</h3>
                    <p className="ps-dist-subtitle">{subtitle}</p>
                    {headerAction}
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

            {displayItems.length === 0 ? (
                <p className="ps-empty-state ps-empty-compact">{emptyMessage}</p>
            ) : (
                <div className="ps-dist-list">
                    {displayItems.map((item, idx) => {
                        const pct = total > 0 ? Math.round((item.amount / total) * 100) : 0;
                        const isEditing = editingId === item.id;
                        const isTop = sortByAmount && idx === 0 && item.amount > 0 && topBadgeLabel;

                        return (
                            <div key={item.id} className={`ps-dist-item ${isTop ? `ps-dist-item-top ${accent}` : ''}`}>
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
                                            <div className="ps-dist-name-wrap">
                                                <span className="ps-dist-name">{item.name}</span>
                                                {item.auto && <span className="ps-auto-badge">AUTO</span>}
                                                {isTop && <span className={`ps-top-badge ${accent}`}>{topBadgeLabel}</span>}
                                            </div>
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
                    <span>{comparisonLabel || 'Remaining after allocation (Holdings − Allocated):'}</span>
                    <strong style={{ color: comparisonTotal - total >= 0 ? '#10b981' : '#f87171' }}>
                        {comparisonTotal - total >= 0 ? '' : '-'}₹{Math.abs(comparisonTotal - total).toLocaleString('en-IN')}
                    </strong>
                </div>
            )}
        </div>
    );
}

function QuickCalculator() {
    const [display, setDisplay] = useState('0');
    const [storedValue, setStoredValue] = useState(null);
    const [pendingOp, setPendingOp] = useState(null);
    const [resetNext, setResetNext] = useState(false);
    const [historyExpr, setHistoryExpr] = useState('');
    const [copied, setCopied] = useState(false);

    const formatResult = (num) => {
        if (!Number.isFinite(num)) return 'Error';
        const rounded = Math.round(num * 1e10) / 1e10;
        return String(rounded);
    };

    const compute = (a, b, op) => {
        switch (op) {
            case '+': return a + b;
            case '-': return a - b;
            case '×': return a * b;
            case '÷': return b === 0 ? NaN : a / b;
            default: return b;
        }
    };

    const handleDigit = (digit) => {
        if (display === 'Error' || resetNext) {
            setDisplay(digit);
            setResetNext(false);
            return;
        }
        setDisplay(display === '0' ? digit : display + digit);
    };

    const handleDecimal = () => {
        if (display === 'Error' || resetNext) {
            setDisplay('0.');
            setResetNext(false);
            return;
        }
        if (!display.includes('.')) {
            setDisplay(`${display}.`);
        }
    };

    const handleOperator = (op) => {
        if (display === 'Error') return;
        const current = parseFloat(display);
        if (storedValue !== null && pendingOp && !resetNext) {
            const result = compute(storedValue, current, pendingOp);
            const formatted = formatResult(result);
            setDisplay(formatted);
            if (formatted === 'Error') {
                setStoredValue(null);
                setPendingOp(null);
                setHistoryExpr('');
                setResetNext(true);
                return;
            }
            setStoredValue(result);
            setHistoryExpr(`${formatted} ${op}`);
        } else {
            setStoredValue(current);
            setHistoryExpr(`${formatResult(current)} ${op}`);
        }
        setPendingOp(op);
        setResetNext(true);
    };

    const handleEquals = () => {
        if (display === 'Error' || pendingOp === null || storedValue === null) return;
        const current = parseFloat(display);
        const result = compute(storedValue, current, pendingOp);
        const formatted = formatResult(result);
        setHistoryExpr(`${formatResult(storedValue)} ${pendingOp} ${formatResult(current)} =`);
        setDisplay(formatted);
        setStoredValue(null);
        setPendingOp(null);
        setResetNext(true);
    };

    const handleClear = () => {
        setDisplay('0');
        setStoredValue(null);
        setPendingOp(null);
        setResetNext(false);
        setHistoryExpr('');
    };

    const handleBackspace = () => {
        if (display === 'Error' || resetNext) {
            setDisplay('0');
            setResetNext(false);
            return;
        }
        if (display.length <= 1 || (display.length === 2 && display.startsWith('-'))) {
            setDisplay('0');
        } else {
            setDisplay(display.slice(0, -1));
        }
    };

    const handlePercent = () => {
        if (display === 'Error') return;
        const current = parseFloat(display);
        const value = storedValue !== null && (pendingOp === '+' || pendingOp === '-')
            ? (storedValue * current) / 100
            : current / 100;
        setDisplay(formatResult(value));
        setResetNext(false);
    };

    const handleToggleSign = () => {
        if (display === 'Error' || display === '0') return;
        setDisplay(display.startsWith('-') ? display.slice(1) : `-${display}`);
    };

    const handleCopy = async () => {
        if (display === 'Error') return;
        try {
            await navigator.clipboard.writeText(display);
            setCopied(true);
            setTimeout(() => setCopied(false), 1400);
        } catch {
            // Clipboard permission ignored
        }
    };

    const handleKeyDown = (e) => {
        if (/^[0-9]$/.test(e.key)) {
            e.preventDefault();
            handleDigit(e.key);
        } else if (e.key === '.') {
            e.preventDefault();
            handleDecimal();
        } else if (e.key === '+') {
            e.preventDefault();
            handleOperator('+');
        } else if (e.key === '-') {
            e.preventDefault();
            handleOperator('-');
        } else if (e.key === '*') {
            e.preventDefault();
            handleOperator('×');
        } else if (e.key === '/') {
            e.preventDefault();
            handleOperator('÷');
        } else if (e.key === '%') {
            e.preventDefault();
            handlePercent();
        } else if (e.key === 'Enter' || e.key === '=') {
            e.preventDefault();
            handleEquals();
        } else if (e.key === 'Backspace') {
            e.preventDefault();
            handleBackspace();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            handleClear();
        }
    };

    return (
        <div className="ps-ledger-divider">
            <div className="glass-card cyan-border ps-calc-card" tabIndex={0} onKeyDown={handleKeyDown}>
                <div className="ps-calc-info">
                    <span className="ps-dist-tag cyan">UTILITY // QUICK ARITHMETIC</span>
                    <h3 className="ps-dist-title">Calculator</h3>
                    <p className="ps-dist-subtitle">
                        Perform quick additions, subtractions, splits, or percentages before logging your monthly income &amp; expenses. Supports keyboard input too.
                    </p>
                    <div className="ps-calc-screen">
                        <div className="ps-calc-expr">{historyExpr || '\u00A0'}</div>
                        <div className="ps-calc-value" data-testid="calc-display">{display}</div>
                    </div>
                    <div className="ps-calc-meta-row">
                        <button type="button" className="ps-chip" onClick={handleCopy}>
                            {copied ? 'COPIED!' : 'COPY RESULT'}
                        </button>
                        <span className="ps-calc-hint">Keys: 0–9, + - * / %, Enter, Backspace, Esc</span>
                    </div>
                </div>

                <div className="ps-calc-keypad" role="group" aria-label="Basic Calculator Keypad">
                    <button type="button" className="ps-calc-key fn" onClick={handleClear}>C</button>
                    <button type="button" className="ps-calc-key fn" onClick={handleBackspace}>⌫</button>
                    <button type="button" className="ps-calc-key fn" onClick={handlePercent}>%</button>
                    <button type="button" className={`ps-calc-key op ${pendingOp === '÷' && resetNext ? 'active' : ''}`} onClick={() => handleOperator('÷')}>÷</button>

                    <button type="button" className="ps-calc-key" onClick={() => handleDigit('7')}>7</button>
                    <button type="button" className="ps-calc-key" onClick={() => handleDigit('8')}>8</button>
                    <button type="button" className="ps-calc-key" onClick={() => handleDigit('9')}>9</button>
                    <button type="button" className={`ps-calc-key op ${pendingOp === '×' && resetNext ? 'active' : ''}`} onClick={() => handleOperator('×')}>×</button>

                    <button type="button" className="ps-calc-key" onClick={() => handleDigit('4')}>4</button>
                    <button type="button" className="ps-calc-key" onClick={() => handleDigit('5')}>5</button>
                    <button type="button" className="ps-calc-key" onClick={() => handleDigit('6')}>6</button>
                    <button type="button" className={`ps-calc-key op ${pendingOp === '-' && resetNext ? 'active' : ''}`} onClick={() => handleOperator('-')}>-</button>

                    <button type="button" className="ps-calc-key" onClick={() => handleDigit('1')}>1</button>
                    <button type="button" className="ps-calc-key" onClick={() => handleDigit('2')}>2</button>
                    <button type="button" className="ps-calc-key" onClick={() => handleDigit('3')}>3</button>
                    <button type="button" className={`ps-calc-key op ${pendingOp === '+' && resetNext ? 'active' : ''}`} onClick={() => handleOperator('+')}>+</button>

                    <button type="button" className="ps-calc-key fn" onClick={handleToggleSign}>±</button>
                    <button type="button" className="ps-calc-key" onClick={() => handleDigit('0')}>0</button>
                    <button type="button" className="ps-calc-key" onClick={handleDecimal}>.</button>
                    <button type="button" className="ps-calc-key eq" onClick={handleEquals}>=</button>
                </div>
            </div>
        </div>
    );
}

export function PersonalSpaceView({ vaultCode, onBack, onLock }) {
    const [activeModule, setActiveModule] = useState('overview');

    // Sync state
    const [syncStatus, setSyncStatus] = useState('syncing');
    const [syncBackend, setSyncBackend] = useState('');
    const [lastSyncedAt, setLastSyncedAt] = useState('');
    const [syncError, setSyncError] = useState('');

    // Financial Tracker state: two Money Distributions + Month-wise Income/Expense Management
    const defaultYM = getDefaultYearMonth();
    const [selectedYear, setSelectedYear] = useState(defaultYM.year);
    const [selectedMonth, setSelectedMonth] = useState(defaultYM.month);
    const [confirmResetMode, setConfirmResetMode] = useState('');
    const [holdingsDist, setHoldingsDist] = useState(() => loadStoredList(STORAGE_KEYS.holdingsDist));
    const [expenseDist, setExpenseDist] = useState(() => loadStoredList(STORAGE_KEYS.expenseDist));
    const [transactions, setTransactions] = useState(() => loadStoredList(STORAGE_KEYS.transactions));
    const [autoSyncDist2, setAutoSyncDist2] = useState(() => localStorage.getItem('ps_dist2_autosync_v1') !== '0');
    const [autoSyncNotice, setAutoSyncNotice] = useState('');

    // Gallery state
    const [photos, setPhotos] = useState(() => loadStoredList(STORAGE_KEYS.photos));
    const [photoTitle, setPhotoTitle] = useState('');
    const [photoUrl, setPhotoUrl] = useState('');
    const [photoTag, setPhotoTag] = useState('Personal');
    const [galleryFilter, setGalleryFilter] = useState('All');
    const [previewPhoto, setPreviewPhoto] = useState(null);
    const [storageNotice, setStorageNotice] = useState('');

    // Notes state
    const [notes, setNotes] = useState(() => loadStoredList(STORAGE_KEYS.notes));
    const [noteTitle, setNoteTitle] = useState('');
    const [noteBody, setNoteBody] = useState('');

    // Goals state
    const [goals, setGoals] = useState(() => loadStoredList(STORAGE_KEYS.goals));
    const [goalTitle, setGoalTitle] = useState('');
    const [goalTag, setGoalTag] = useState('Personal');

    // Vault Links state
    const [links, setLinks] = useState(() => loadStoredList(STORAGE_KEYS.links));
    const [linkLabel, setLinkLabel] = useState('');
    const [linkUrl, setLinkUrl] = useState('');

    useEffect(() => { window.scrollTo(0, 0); }, [activeModule]);

    const applyVaultState = (vault) => {
        setHoldingsDist(Array.isArray(vault.holdingsDist) ? vault.holdingsDist : []);
        setExpenseDist(Array.isArray(vault.expenseDist) ? vault.expenseDist : []);
        setTransactions(Array.isArray(vault.transactions) ? vault.transactions : []);
        setPhotos(Array.isArray(vault.photos) ? vault.photos : []);
        setNotes(Array.isArray(vault.notes) ? vault.notes : []);
        setGoals(Array.isArray(vault.goals) ? vault.goals : []);
        setLinks(Array.isArray(vault.links) ? vault.links : []);
        writeLocalVault(vault);
    };

    const pushVaultToCloud = async (vaultPayload) => {
        if (!vaultCode) return;
        setSyncStatus('syncing');
        setSyncError('');
        try {
            const response = await fetch('/api/vault', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'x-vault-code': vaultCode,
                },
                body: JSON.stringify({
                    ...vaultPayload,
                    updatedAt: new Date().toISOString(),
                }),
            });
            const contentType = response.headers.get('content-type') || '';
            if (!contentType.includes('application/json')) {
                setSyncStatus('local-only');
                return;
            }
            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.error || 'Failed to sync vault');
            }
            if (result.configured === false) {
                setSyncStatus('local-only');
                return;
            }
            localStorage.setItem(CLOUD_MIGRATED_KEY, '1');
            setSyncBackend(result.backend || 'cloud');
            setLastSyncedAt(new Date().toLocaleTimeString());
            setSyncStatus('synced');
        } catch (err) {
            setSyncStatus('error');
            setSyncError(err.message || 'Cloud sync failed');
        }
    };

    const syncVaultFromCloud = async () => {
        if (!vaultCode) return;
        setSyncStatus('syncing');
        setSyncError('');
        try {
            const response = await fetch('/api/vault', {
                headers: { 'x-vault-code': vaultCode },
                cache: 'no-store',
            });
            const contentType = response.headers.get('content-type') || '';
            if (!contentType.includes('application/json')) {
                setSyncStatus('local-only');
                return;
            }
            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.error || 'Unable to load cloud vault');
            }
            if (!result.configured) {
                setSyncStatus('local-only');
                return;
            }

            setSyncBackend(result.backend || 'cloud');
            const localVault = readLocalVault();
            const alreadyMigrated = localStorage.getItem(CLOUD_MIGRATED_KEY) === '1';

            if (!result.data) {
                if (hasAnyVaultData(localVault)) {
                    await pushVaultToCloud(localVault);
                    return;
                }
                localStorage.setItem(CLOUD_MIGRATED_KEY, '1');
                setLastSyncedAt(new Date().toLocaleTimeString());
                setSyncStatus('synced');
                return;
            }

            if (!alreadyMigrated && hasAnyVaultData(localVault)) {
                const merged = mergeVaultSnapshots(result.data, localVault);
                applyVaultState(merged);
                await pushVaultToCloud(merged);
                return;
            }

            applyVaultState(result.data);
            localStorage.setItem(CLOUD_MIGRATED_KEY, '1');
            setLastSyncedAt(new Date().toLocaleTimeString());
            setSyncStatus('synced');
        } catch (err) {
            setSyncStatus('error');
            setSyncError(err.message || 'Cloud sync failed');
        }
    };

    useEffect(() => {
        syncVaultFromCloud();
    }, [vaultCode]);

    const commitVaultUpdate = (patch) => {
        const nextVault = {
            holdingsDist,
            expenseDist,
            transactions,
            photos,
            notes,
            goals,
            links,
            ...patch,
        };
        if ('holdingsDist' in patch) setHoldingsDist(patch.holdingsDist);
        if ('expenseDist' in patch) setExpenseDist(patch.expenseDist);
        if ('transactions' in patch) setTransactions(patch.transactions);
        if ('photos' in patch) setPhotos(patch.photos);
        if ('notes' in patch) setNotes(patch.notes);
        if ('goals' in patch) setGoals(patch.goals);
        if ('links' in patch) setLinks(patch.links);

        const localOk = writeLocalVault(nextVault);
        if (!localOk && 'photos' in patch) {
            setStorageNotice('Browser local cache quota is full, syncing photo to cloud.');
        } else {
            setStorageNotice('');
        }
        pushVaultToCloud(nextVault);
    };

    const handleExportBackup = () => {
        const payload = {
            holdingsDist,
            expenseDist,
            transactions,
            photos,
            notes,
            goals,
            links,
            exportedAt: new Date().toISOString(),
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `personal-vault-backup-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const handleImportBackup = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const parsed = JSON.parse(reader.result);
                const merged = mergeVaultSnapshots(parsed, readLocalVault());
                applyVaultState(merged);
                pushVaultToCloud(merged);
                setStorageNotice('');
            } catch {
                setStorageNotice('Invalid backup JSON file.');
            }
        };
        reader.readAsText(file);
        e.target.value = '';
    };

    const selectedMonthKey = `${selectedYear}-${selectedMonth}`;
    const selectedMonthMeta = MONTHS.find(m => m.num === selectedMonth) || MONTHS[11];

    const totalHoldings = holdingsDist.reduce((acc, item) => acc + item.amount, 0);
    const totalAllocated = expenseDist.reduce((acc, item) => acc + item.amount, 0);

    const monthTransactions = transactions.filter(t => getTxMonthKey(t) === selectedMonthKey);
    const monthIncomeItems = monthTransactions
        .filter(t => t.type === 'income')
        .map(t => ({ id: t.id, name: t.desc || t.category || 'Income', amount: t.amount, auto: t.source === 'dist2-auto' }));
    const monthExpenseItems = monthTransactions
        .filter(t => t.type === 'expense')
        .map(t => ({ id: t.id, name: t.desc || t.category || 'Expense', amount: t.amount, auto: t.source === 'dist2-auto' }));

    const monthIncomeTotal = monthIncomeItems.reduce((acc, item) => acc + item.amount, 0);
    const monthExpenseTotal = monthExpenseItems.reduce((acc, item) => acc + item.amount, 0);
    const monthNetBalance = monthIncomeTotal - monthExpenseTotal;
    const topMonthExpense = [...monthExpenseItems].sort((a, b) => b.amount - a.amount)[0] || null;

    const yearlyBreakdown = MONTHS.map(m => {
        const key = `${selectedYear}-${m.num}`;
        const list = transactions.filter(t => getTxMonthKey(t) === key);
        const inc = list.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
        const expList = list.filter(t => t.type === 'expense');
        const exp = expList.reduce((sum, t) => sum + t.amount, 0);
        const topExp = [...expList].sort((a, b) => b.amount - a.amount)[0] || null;
        return {
            ...m,
            key,
            income: inc,
            expense: exp,
            net: inc - exp,
            topExpense: topExp,
        };
    });

    const addHolding = (name, amount) => {
        commitVaultUpdate({ holdingsDist: [...holdingsDist, { id: Date.now(), name, amount }] });
    };

    const updateHolding = (id, name, amount) => {
        commitVaultUpdate({
            holdingsDist: holdingsDist.map(item => item.id === id ? { ...item, name, amount } : item),
        });
    };

    const deleteHolding = (id) => {
        commitVaultUpdate({ holdingsDist: holdingsDist.filter(item => item.id !== id) });
    };

    const buildMonthlyTransaction = (type, name, amount, source = 'manual') => {
        const current = getDefaultYearMonth();
        const isCurrentMonth = selectedMonthKey === `${current.year}-${current.month}`;
        const dateStr = isCurrentMonth ? new Date().toISOString().slice(0, 10) : `${selectedMonthKey}-01`;
        return {
            id: Date.now() + Math.floor(Math.random() * 1000),
            desc: name,
            amount,
            type,
            category: name,
            month: selectedMonthKey,
            date: dateStr,
            source,
        };
    };

    const toggleAutoSyncDist2 = () => {
        setAutoSyncDist2(prev => {
            const next = !prev;
            try {
                localStorage.setItem('ps_dist2_autosync_v1', next ? '1' : '0');
            } catch {
                // Ignore storage failure
            }
            if (!next) setAutoSyncNotice('');
            return next;
        });
    };

    const addExpenseDist = (name, amount) => {
        const nextDist = [...expenseDist, { id: Date.now(), name, amount }];
        if (autoSyncDist2 && amount > 0) {
            const autoTx = buildMonthlyTransaction('income', name, amount, 'dist2-auto');
            commitVaultUpdate({
                expenseDist: nextDist,
                transactions: [autoTx, ...transactions],
            });
            setAutoSyncNotice(`Auto-logged +₹${amount.toLocaleString('en-IN')} to Income (${name}) for ${selectedMonthMeta.short} ${selectedYear}`);
        } else {
            commitVaultUpdate({ expenseDist: nextDist });
        }
    };

    const updateExpenseDist = (id, name, amount) => {
        const prevItem = expenseDist.find(item => item.id === id);
        const nextDist = expenseDist.map(item => item.id === id ? { ...item, name, amount } : item);

        if (autoSyncDist2 && prevItem) {
            const diff = Math.round((amount - prevItem.amount) * 100) / 100;
            if (diff > 0) {
                const autoTx = buildMonthlyTransaction('income', name, diff, 'dist2-auto');
                commitVaultUpdate({
                    expenseDist: nextDist,
                    transactions: [autoTx, ...transactions],
                });
                setAutoSyncNotice(`Auto-logged +₹${diff.toLocaleString('en-IN')} to Income (${name}) for ${selectedMonthMeta.short} ${selectedYear}`);
                return;
            }
            if (diff < 0) {
                const spent = Math.abs(diff);
                const autoTx = buildMonthlyTransaction('expense', name, spent, 'dist2-auto');
                commitVaultUpdate({
                    expenseDist: nextDist,
                    transactions: [autoTx, ...transactions],
                });
                setAutoSyncNotice(`Auto-logged -₹${spent.toLocaleString('en-IN')} to Expense (${name}) for ${selectedMonthMeta.short} ${selectedYear}`);
                return;
            }
        }

        commitVaultUpdate({ expenseDist: nextDist });
    };

    const deleteExpenseDist = (id) => {
        commitVaultUpdate({ expenseDist: expenseDist.filter(item => item.id !== id) });
    };

    const addMonthlyEntry = (type, name, amount) => {
        commitVaultUpdate({
            transactions: [buildMonthlyTransaction(type, name, amount, 'manual'), ...transactions],
        });
    };

    const updateMonthlyEntry = (id, name, amount) => {
        commitVaultUpdate({
            transactions: transactions.map(t => (
                t.id === id ? { ...t, desc: name, category: name, amount } : t
            )),
        });
    };

    const deleteMonthlyEntry = (id) => {
        commitVaultUpdate({ transactions: transactions.filter(t => t.id !== id) });
    };

    const handleResetMonth = () => {
        commitVaultUpdate({
            transactions: transactions.filter(t => getTxMonthKey(t) !== selectedMonthKey),
        });
        setConfirmResetMode('');
    };

    const handleResetYear = () => {
        commitVaultUpdate({
            transactions: transactions.filter(t => !getTxMonthKey(t).startsWith(`${selectedYear}-`)),
        });
        setConfirmResetMode('');
    };

    const handleAddPhotoUrl = (e) => {
        e.preventDefault();
        if (!photoUrl.trim()) return;
        commitVaultUpdate({
            photos: [{
                id: Date.now(),
                title: photoTitle.trim() || 'Untitled Snapshot',
                src: photoUrl.trim(),
                tag: photoTag,
                date: new Date().toISOString().slice(0, 10),
            }, ...photos],
        });
        setPhotoTitle('');
        setPhotoUrl('');
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        try {
            const compressedDataUrl = await compressImageFile(file);
            commitVaultUpdate({
                photos: [{
                    id: Date.now(),
                    title: photoTitle.trim() || file.name.replace(/\.[^.]+$/, ''),
                    src: compressedDataUrl,
                    tag: photoTag,
                    date: new Date().toISOString().slice(0, 10),
                }, ...photos],
            });
            setPhotoTitle('');
        } catch {
            setStorageNotice('Unable to process this image file.');
        }
    };

    const deletePhoto = (id) => {
        commitVaultUpdate({ photos: photos.filter(p => p.id !== id) });
        if (previewPhoto?.id === id) setPreviewPhoto(null);
    };

    const addNote = (e) => {
        e.preventDefault();
        if (!noteTitle.trim() && !noteBody.trim()) return;
        commitVaultUpdate({
            notes: [{
                id: Date.now(),
                title: noteTitle.trim() || 'Untitled Note',
                body: noteBody.trim(),
                pinned: false,
                updatedAt: new Date().toLocaleDateString(),
            }, ...notes],
        });
        setNoteTitle('');
        setNoteBody('');
    };

    const togglePinNote = (id) => {
        commitVaultUpdate({
            notes: notes
                .map(n => n.id === id ? { ...n, pinned: !n.pinned } : n)
                .sort((a, b) => Number(b.pinned) - Number(a.pinned)),
        });
    };

    const deleteNote = (id) => {
        commitVaultUpdate({ notes: notes.filter(n => n.id !== id) });
    };

    const addGoal = (e) => {
        e.preventDefault();
        if (!goalTitle.trim()) return;
        commitVaultUpdate({
            goals: [{
                id: Date.now(),
                title: goalTitle.trim(),
                tag: goalTag,
                done: false,
            }, ...goals],
        });
        setGoalTitle('');
    };

    const toggleGoal = (id) => {
        commitVaultUpdate({ goals: goals.map(g => g.id === id ? { ...g, done: !g.done } : g) });
    };

    const deleteGoal = (id) => {
        commitVaultUpdate({ goals: goals.filter(g => g.id !== id) });
    };

    const addVaultLink = (e) => {
        e.preventDefault();
        if (!linkLabel.trim() || !linkUrl.trim()) return;
        const normalizedUrl = /^https?:\/\//i.test(linkUrl.trim()) ? linkUrl.trim() : `https://${linkUrl.trim()}`;
        commitVaultUpdate({ links: [{ id: Date.now(), label: linkLabel.trim(), url: normalizedUrl }, ...links] });
        setLinkLabel('');
        setLinkUrl('');
    };

    const deleteVaultLink = (id) => {
        commitVaultUpdate({ links: links.filter(l => l.id !== id) });
    };

    const yearOptions = Array.from(new Set([
        '2025',
        '2026',
        '2027',
        defaultYM.year,
        ...transactions.map(t => getTxMonthKey(t).slice(0, 4)),
    ])).sort();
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
                    <div className="ps-sync-toolbar">
                        <div className={`ps-sync-pill ${syncStatus}`}>
                            <span className="status-dot"></span>
                            {syncStatus === 'synced' && `CLOUD SYNCED (${syncBackend.toUpperCase()})${lastSyncedAt ? ` • ${lastSyncedAt}` : ''}`}
                            {syncStatus === 'syncing' && 'SYNCING WITH CLOUD VAULT...'}
                            {syncStatus === 'local-only' && 'LOCAL BROWSER ONLY — CLOUD DB NOT CONNECTED'}
                            {syncStatus === 'error' && `SYNC ERROR: ${syncError}`}
                        </div>

                        <div className="ps-sync-actions">
                            <button type="button" className="ps-chip" onClick={syncVaultFromCloud} disabled={syncStatus === 'syncing'}>
                                SYNC NOW
                            </button>
                            <button type="button" className="ps-chip" onClick={handleExportBackup}>
                                EXPORT JSON
                            </button>
                            <label className="ps-chip" style={{ cursor: 'pointer' }}>
                                IMPORT JSON
                                <input type="file" accept="application/json" onChange={handleImportBackup} hidden />
                            </label>
                        </div>
                    </div>

                    {syncStatus === 'local-only' && (
                        <div className="ps-sync-notice">
                            Cross-device sync requires connecting a cloud store in Vercel (e.g., Upstash Redis via Vercel Storage). Until connected, changes save only to this device&apos;s browser, or you can transfer data with Export/Import JSON.
                        </div>
                    )}

                    <h1 className="section-title" style={{ marginBottom: '0.6rem', textAlign: 'left' }}>
                        AUGUSTINE&apos;S <span style={{ color: 'var(--accent-cyan)' }}>PERSONAL SPACE.</span>
                    </h1>
                    <p className="ps-subtitle">
                        Private command center for finances, memories, notes, goals, and personal tools across all your devices.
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
                            <div className="terminal-title">augustine@vault: ~/finance — distributions &amp; monthly analytics</div>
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
                                    <span className="ps-stat-label">INCOME ({selectedMonthMeta.short} {selectedYear})</span>
                                    <span className="ps-stat-value green">+₹{monthIncomeTotal.toLocaleString('en-IN')}</span>
                                </div>
                                <div className="glass-card ps-stat-card">
                                    <span className="ps-stat-label">EXPENSE ({selectedMonthMeta.short} {selectedYear})</span>
                                    <span className="ps-stat-value red">-₹{monthExpenseTotal.toLocaleString('en-IN')}</span>
                                </div>
                                <div className="glass-card ps-stat-card">
                                    <span className="ps-stat-label">MOST EXPENSE ({selectedMonthMeta.short})</span>
                                    <span className="ps-stat-value purple" style={{ fontSize: topMonthExpense ? '1.35rem' : '1.85rem' }}>
                                        {topMonthExpense ? `₹${topMonthExpense.amount.toLocaleString('en-IN')}` : '₹0'}
                                    </span>
                                    <span className="ps-stat-meta">{topMonthExpense ? topMonthExpense.name : 'No expenses yet'}</span>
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
                                    headerAction={(
                                        <div className="ps-autosync-wrap">
                                            <button
                                                type="button"
                                                className={`ps-chip ${autoSyncDist2 ? 'active' : ''}`}
                                                onClick={toggleAutoSyncDist2}
                                                title="When ON: adding an item logs Income; lowering its amount logs Expense; raising its amount logs Income."
                                            >
                                                AUTO-LOG INCOME/EXPENSE: {autoSyncDist2 ? 'ON' : 'OFF'}
                                            </button>
                                            {autoSyncNotice && <span className="ps-autosync-note">{autoSyncNotice}</span>}
                                        </div>
                                    )}
                                />
                            </div>

                            <QuickCalculator />

                            <div className="ps-ledger-divider">
                                <div className="ps-month-bar-header">
                                    <div>
                                        <span className="ps-dist-tag cyan">MONTH-WISE INCOME &amp; EXPENSE MANAGEMENT</span>
                                        <h3 className="ps-dist-title">{selectedMonthMeta.name} {selectedYear}</h3>
                                    </div>
                                    <div className="ps-month-controls">
                                        <select
                                            value={selectedYear}
                                            onChange={(e) => { setSelectedYear(e.target.value); setConfirmResetMode(''); }}
                                            className="ps-field ps-year-select"
                                            aria-label="Select Year"
                                        >
                                            {yearOptions.map(yr => (
                                                <option key={yr} value={yr}>{yr}</option>
                                            ))}
                                        </select>

                                        {confirmResetMode === 'month' ? (
                                            <div className="ps-confirm-reset">
                                                <button type="button" className="ps-del-btn ps-reset-confirm-btn" onClick={handleResetMonth}>
                                                    CONFIRM CLEAR {selectedMonthMeta.short}
                                                </button>
                                                <button type="button" className="ps-chip" onClick={() => setConfirmResetMode('')}>CANCEL</button>
                                            </div>
                                        ) : confirmResetMode === 'year' ? (
                                            <div className="ps-confirm-reset">
                                                <button type="button" className="ps-del-btn ps-reset-confirm-btn" onClick={handleResetYear}>
                                                    CONFIRM RESET {selectedYear}
                                                </button>
                                                <button type="button" className="ps-chip" onClick={() => setConfirmResetMode('')}>CANCEL</button>
                                            </div>
                                        ) : (
                                            <>
                                                <button type="button" className="ps-chip" onClick={() => setConfirmResetMode('month')}>
                                                    CLEAR {selectedMonthMeta.short}
                                                </button>
                                                <button type="button" className="ps-chip ps-chip-danger" onClick={() => setConfirmResetMode('year')}>
                                                    NEW YEAR RESET ({selectedYear})
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>

                                <div className="ps-month-pills">
                                    {MONTHS.map(m => {
                                        const summary = yearlyBreakdown.find(b => b.num === m.num);
                                        const hasData = summary && (summary.income > 0 || summary.expense > 0);
                                        return (
                                            <button
                                                key={m.num}
                                                type="button"
                                                className={`ps-month-pill ${selectedMonth === m.num ? 'active' : ''} ${hasData ? 'has-data' : ''}`}
                                                onClick={() => { setSelectedMonth(m.num); setConfirmResetMode(''); }}
                                            >
                                                <span>{m.short}</span>
                                                {hasData && <span className="ps-month-dot"></span>}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="ps-dist-grid">
                                <DistributionPanel
                                    title={`Income Management (${selectedMonthMeta.short} ${selectedYear})`}
                                    subtitle={`Add and track every income source for ${selectedMonthMeta.name} ${selectedYear}.`}
                                    tag="INCOME MANAGEMENT"
                                    accent="green"
                                    totalLabel={`INCOME (${selectedMonthMeta.short})`}
                                    namePlaceholder="Income source (e.g., Salary, Freelance)"
                                    emptyMessage={`$ ls ./income/${selectedMonthKey} — ₹0 recorded for ${selectedMonthMeta.name} ${selectedYear}.`}
                                    items={monthIncomeItems}
                                    onAdd={(name, amount) => addMonthlyEntry('income', name, amount)}
                                    onUpdate={updateMonthlyEntry}
                                    onDelete={deleteMonthlyEntry}
                                    sortByAmount
                                    topBadgeLabel="#1 TOP INCOME"
                                />
                                <DistributionPanel
                                    title={`Expense Management (${selectedMonthMeta.short} ${selectedYear})`}
                                    subtitle={`Ranked highest to lowest so you can instantly spot your most expense in ${selectedMonthMeta.name}.`}
                                    tag="EXPENSE MANAGEMENT"
                                    accent="red"
                                    totalLabel={`EXPENSE (${selectedMonthMeta.short})`}
                                    namePlaceholder="Expense item (e.g., Petrol, Food, Rent)"
                                    emptyMessage={`$ ls ./expense/${selectedMonthKey} — ₹0 recorded for ${selectedMonthMeta.name} ${selectedYear}.`}
                                    items={monthExpenseItems}
                                    onAdd={(name, amount) => addMonthlyEntry('expense', name, amount)}
                                    onUpdate={updateMonthlyEntry}
                                    onDelete={deleteMonthlyEntry}
                                    comparisonTotal={monthIncomeTotal}
                                    comparisonLabel={`Net Monthly Savings (${selectedMonthMeta.short} Income − Expense):`}
                                    sortByAmount
                                    topBadgeLabel="#1 MOST EXPENSE"
                                />
                            </div>

                            <div className="ps-ledger-divider">
                                <span className="ps-dist-tag purple">YEARLY OVERVIEW // {selectedYear}</span>
                                <h3 className="ps-dist-title" style={{ marginBottom: '1rem' }}>Month-by-Month Summary (Jan – Dec {selectedYear})</h3>
                                <div className="cert-output-container" style={{ overflowX: 'auto', marginTop: 0 }}>
                                    <table className="cert-table">
                                        <thead>
                                            <tr>
                                                <th>Month</th>
                                                <th>Income</th>
                                                <th>Expenses</th>
                                                <th>Net</th>
                                                <th>Most Expense</th>
                                                <th>View</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {yearlyBreakdown.map(row => (
                                                <tr
                                                    key={row.key}
                                                    className={`cert-row ${selectedMonth === row.num ? 'ps-month-row-active' : ''}`}
                                                    style={{ cursor: 'pointer' }}
                                                    onClick={() => setSelectedMonth(row.num)}
                                                >
                                                    <td style={{ color: selectedMonth === row.num ? 'var(--accent-cyan)' : '#fff', fontWeight: '700' }}>
                                                        {row.name} {selectedYear}
                                                    </td>
                                                    <td style={{ color: row.income > 0 ? '#10b981' : '#94a3b8' }}>
                                                        ₹{row.income.toLocaleString('en-IN')}
                                                    </td>
                                                    <td style={{ color: row.expense > 0 ? '#f87171' : '#94a3b8' }}>
                                                        ₹{row.expense.toLocaleString('en-IN')}
                                                    </td>
                                                    <td style={{ color: row.net > 0 ? '#10b981' : row.net < 0 ? '#f87171' : '#94a3b8', fontWeight: '700' }}>
                                                        {row.net < 0 ? '-' : ''}₹{Math.abs(row.net).toLocaleString('en-IN')}
                                                    </td>
                                                    <td style={{ color: row.topExpense ? 'var(--accent-purple)' : '#94a3b8' }}>
                                                        {row.topExpense ? `${row.topExpense.desc} (₹${row.topExpense.amount.toLocaleString('en-IN')})` : '—'}
                                                    </td>
                                                    <td>
                                                        <span className={`ps-chip ${selectedMonth === row.num ? 'active' : ''}`}>
                                                            {selectedMonth === row.num ? 'ACTIVE' : 'OPEN'}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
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
