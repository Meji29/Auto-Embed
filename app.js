function embedDomain(value) {
    const input = value.trim().toLowerCase();
    if (!input || (!input.includes('.') && !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(input))) return null;
    const host = input.includes('.') ? input.replace(/^https?:\/\//, '').replace(/\/$/, '') : input + 'x.com';
    const label = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
    if (host.length > 253 || !/\.[a-z]{2,}$/.test(host) || !host.split('.').every(part => label.test(part))) {
        return null;
    }
    return host;
}

function transformLinks(input, domain) {
    const links = input.trim().split(/\s+|(?<![=?&#])(?=https?:\/\/)/i).filter(Boolean);
    const result = [];
    links.forEach((link, index) => {
        if (index && index % 5 === 0) result.push('--------------------------');
        result.push(link.replace(/^(?:https?:\/\/)?(?:www\.)?(x\.com|twitter\.com|fixvx\.com|mpregx\.com|bsky\.app|instagram\.com)(?=[/?#]|$)/i,
            (original, host) => {
                switch (host.toLowerCase()) {
                    case 'bsky.app': return 'https://fxbsky.app';
                    case 'instagram.com': return 'https://ddinstagram.com';
                    default: return domain ? 'https://' + domain : original;
                }
            }));
    });
    return result.join('\n');
}

function setup() {
    const byId = id => document.getElementById(id);
    const input = byId('linkInput');
    const output = byId('linkOutput');
    const custom = byId('custom');
    const copy = byId('copy');
    const feedback = byId('feedback');

    function update() {
        const provider = byId('provider').value;
        const isCustom = provider === 'custom';
        byId('customField').hidden = !isCustom;
        const domain = embedDomain(isCustom ? custom.value : provider);
        custom.setAttribute('aria-invalid', String(!domain));
        byId('error').textContent = domain || !custom.value ? '' : 'Enter a valid prefix or domain without a path.';
        output.value = domain ? transformLinks(input.value, domain) : '';
        copy.disabled = !output.value;
        byId('clear').disabled = !input.value;
        feedback.textContent = '';
    }

    byId('provider').addEventListener('change', update);
    input.addEventListener('input', update);
    custom.addEventListener('input', update);
    byId('clear').onclick = () => {
        input.value = '';
        update();
        input.focus();
    };
    copy.onclick = async () => {
        try {
            await navigator.clipboard.writeText(output.value);
            feedback.textContent = 'Links copied!';
        } catch {
            output.select();
            feedback.textContent = 'Copy the selected text manually.';
        }
    };
    update();
}

if (typeof document !== 'undefined') setup();
if (typeof module !== 'undefined') module.exports = { embedDomain, transformLinks };
