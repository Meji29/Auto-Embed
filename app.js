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
    links.forEach(link => {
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

const groupSize = 5;

function groupLinks(text) {
    if (!text) return [];
    const links = text.split('\n');
    const groups = [];
    for (let i = 0; i < links.length; i += groupSize) {
        groups.push(links.slice(i, i + groupSize).join('\n'));
    }
    return groups;
}

function setup() {
    const byId = id => document.getElementById(id);
    const input = byId('linkInput');
    const output = byId('linkOutput');
    const custom = byId('custom');
    const copy = byId('copy');
    const feedback = byId('feedback');

    const tabs = byId('tabs');
    const panel = byId('panel');
    let groups = [];
    let active = 0;

    function showGroup(index, focus = false) {
        active = index;
        output.value = groups[index] || '';
        output.scrollTop = 0;
        copy.disabled = !output.value;
        feedback.textContent = '';
        const selected = tabs.children[index];
        if (!selected) {
            panel.removeAttribute('aria-labelledby');
            return;
        }
        for (const tab of tabs.children) {
            tab.setAttribute('aria-selected', String(tab === selected));
            tab.tabIndex = tab === selected ? 0 : -1;
        }
        panel.setAttribute('aria-labelledby', selected.id);
        if (focus) selected.focus();
        if (selected.offsetLeft < tabs.scrollLeft || selected.offsetLeft + selected.offsetWidth > tabs.scrollLeft + tabs.clientWidth) {
            tabs.scrollLeft = selected.offsetLeft;
        }
    }

    function renderTabs() {
        tabs.replaceChildren();
        tabs.hidden = !groups.length;
        groups.forEach((group, index) => {
            const start = index * groupSize + 1;
            const end = start + group.split('\n').length - 1;
            const tab = document.createElement('button');
            tab.id = 'group-' + index;
            tab.textContent = start === end ? String(start) : start + '–' + end;
            tab.setAttribute('role', 'tab');
            tab.setAttribute('aria-controls', 'panel');
            tab.setAttribute('aria-label', start === end ? 'Link ' + start : 'Links ' + start + ' to ' + end);
            tab.onclick = () => showGroup(index, true);
            tabs.append(tab);
        });
        showGroup(Math.max(0, Math.min(active, groups.length - 1)));
    }

    tabs.addEventListener('keydown', event => {
        const count = groups.length;
        const keys = {
            ArrowLeft: (active + count - 1) % count,
            ArrowRight: (active + 1) % count,
            Home: 0,
            End: count - 1
        };
        if (!Object.hasOwn(keys, event.key)) return;
        event.preventDefault();
        showGroup(keys[event.key], true);
    });

    function update() {
        const provider = byId('provider').value;
        const isCustom = provider === 'custom';
        byId('customField').hidden = !isCustom;
        const domain = embedDomain(isCustom ? custom.value : provider);
        custom.setAttribute('aria-invalid', String(!domain));
        byId('error').textContent = domain || !custom.value ? '' : 'Enter a valid prefix or domain without a path.';
        groups = domain ? groupLinks(transformLinks(input.value, domain)) : [];
        byId('clear').disabled = !input.value;
        renderTabs();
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
if (typeof module !== 'undefined') module.exports = { embedDomain, transformLinks, groupLinks };
