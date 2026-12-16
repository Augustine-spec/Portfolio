import crypto from 'node:crypto';

const DEFAULT_PASSCODE_HASH = '7a287ad1685dbb86e46284be4680412ea17a860c46f4c690079946d73901d668';
const VAULT_REDIS_KEY = process.env.VAULT_STORAGE_KEY || 'augustine_personal_vault_v1';
const GIST_FILENAME = 'personal_vault.json';

function isAuthorized(req) {
    const providedCode = req.headers['x-vault-code'];
    if (typeof providedCode !== 'string' || !providedCode.trim()) return false;

    const expectedHash = (process.env.VAULT_PASSCODE_HASH || DEFAULT_PASSCODE_HASH).toLowerCase();
    const actualHash = crypto.createHash('sha256').update(providedCode.trim(), 'utf8').digest('hex');

    if (actualHash.length !== expectedHash.length) return false;
    return crypto.timingSafeEqual(Buffer.from(actualHash, 'utf8'), Buffer.from(expectedHash, 'utf8'));
}

function getStorageConfig() {
    const redisUrl = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
    const redisToken = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
    if (redisUrl && redisToken) {
        return { type: 'redis', url: redisUrl.replace(/\/$/, ''), token: redisToken };
    }

    const gistToken = process.env.VAULT_GITHUB_TOKEN;
    const gistId = process.env.VAULT_GIST_ID;
    if (gistToken && gistId) {
        return { type: 'gist', token: gistToken, gistId };
    }

    return null;
}

async function readFromRedis(config) {
    const response = await fetch(`${config.url}/get/${encodeURIComponent(VAULT_REDIS_KEY)}`, {
        headers: { Authorization: `Bearer ${config.token}` },
    });
    if (!response.ok) {
        throw new Error(`Redis read failed (${response.status})`);
    }
    const payload = await response.json();
    if (!payload.result) return null;
    return typeof payload.result === 'string' ? JSON.parse(payload.result) : payload.result;
}

async function writeToRedis(config, vaultData) {
    const response = await fetch(config.url, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${config.token}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(['SET', VAULT_REDIS_KEY, JSON.stringify(vaultData)]),
    });
    if (!response.ok) {
        throw new Error(`Redis write failed (${response.status})`);
    }
}

async function readFromGist(config) {
    const response = await fetch(`https://api.github.com/gists/${config.gistId}`, {
        headers: {
            Authorization: `Bearer ${config.token}`,
            Accept: 'application/vnd.github+json',
            'User-Agent': 'portfolio-personal-vault',
        },
    });
    if (!response.ok) {
        throw new Error(`Gist read failed (${response.status})`);
    }
    const gist = await response.json();
    const content = gist.files?.[GIST_FILENAME]?.content;
    return content ? JSON.parse(content) : null;
}

async function writeToGist(config, vaultData) {
    const response = await fetch(`https://api.github.com/gists/${config.gistId}`, {
        method: 'PATCH',
        headers: {
            Authorization: `Bearer ${config.token}`,
            Accept: 'application/vnd.github+json',
            'Content-Type': 'application/json',
            'User-Agent': 'portfolio-personal-vault',
        },
        body: JSON.stringify({
            files: {
                [GIST_FILENAME]: {
                    content: JSON.stringify(vaultData, null, 2),
                },
            },
        }),
    });
    if (!response.ok) {
        throw new Error(`Gist write failed (${response.status})`);
    }
}

export default async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');

    if (!isAuthorized(req)) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    const storage = getStorageConfig();
    if (!storage) {
        return res.status(200).json({
            configured: false,
            data: null,
            message: 'Cloud storage is not configured on the server yet.',
        });
    }

    try {
        if (req.method === 'GET') {
            const data = storage.type === 'redis'
                ? await readFromRedis(storage)
                : await readFromGist(storage);
            return res.status(200).json({ configured: true, backend: storage.type, data });
        }

        if (req.method === 'PUT') {
            const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
            if (!body || typeof body !== 'object') {
                return res.status(400).json({ error: 'Invalid vault payload' });
            }

            const vaultData = {
                holdingsDist: Array.isArray(body.holdingsDist) ? body.holdingsDist : [],
                expenseDist: Array.isArray(body.expenseDist) ? body.expenseDist : [],
                transactions: Array.isArray(body.transactions) ? body.transactions : [],
                photos: Array.isArray(body.photos) ? body.photos : [],
                notes: Array.isArray(body.notes) ? body.notes : [],
                goals: Array.isArray(body.goals) ? body.goals : [],
                links: Array.isArray(body.links) ? body.links : [],
                updatedAt: body.updatedAt || new Date().toISOString(),
            };

            if (storage.type === 'redis') {
                await writeToRedis(storage, vaultData);
            } else {
                await writeToGist(storage, vaultData);
            }

            return res.status(200).json({ configured: true, backend: storage.type, updatedAt: vaultData.updatedAt });
        }

        return res.status(405).json({ error: 'Method not allowed' });
    } catch (error) {
        return res.status(500).json({ error: error.message || 'Vault sync error' });
    }
}
