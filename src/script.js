
const yearElement = document.querySelector('#year');

if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
}

(function setupMobileNavigation() {
    const navbars = document.querySelectorAll('.navbar');

    navbars.forEach(navbar => {
        if (navbar.querySelector('.nav-toggle')) return;

        const navLinks = navbar.querySelector('.nav-links');
        if (!navLinks) return;

        const toggleButton = document.createElement('button');
        toggleButton.type = 'button';
        toggleButton.className = 'nav-toggle';
        toggleButton.setAttribute('aria-expanded', 'false');
        toggleButton.setAttribute('aria-label', 'Menü öffnen');
        toggleButton.innerHTML = '<span></span><span></span><span></span><span class="sr-only">Menü</span>';

        const navId = navLinks.id || `nav-menu-${Math.random().toString(36).slice(2, 9)}`;
        navLinks.id = navId;
        toggleButton.setAttribute('aria-controls', navId);

        toggleButton.addEventListener('click', () => {
            const isOpen = navbar.classList.toggle('nav-open');
            toggleButton.setAttribute('aria-expanded', String(isOpen));
            toggleButton.setAttribute('aria-label', isOpen ? 'Menü schliessen' : 'Menü öffnen');
        });

        navbar.insertBefore(toggleButton, navLinks);

        navLinks.querySelectorAll('.nav-item').forEach(item => {
            const link = item.querySelector(':scope > .nav-link');
            const submenu = item.querySelector(':scope > .nav-submenu');
            if (!link || !submenu) return;

            link.setAttribute('aria-expanded', 'false');
            link.setAttribute('aria-haspopup', 'true');

            link.addEventListener('click', event => {
                event.preventDefault();

                navLinks.querySelectorAll('.nav-item.is-open').forEach(openItem => {
                    if (openItem !== item) {
                        openItem.classList.remove('is-open');
                        const openLink = openItem.querySelector(':scope > .nav-link');
                        if (openLink) openLink.setAttribute('aria-expanded', 'false');
                    }
                });

                const isOpen = item.classList.toggle('is-open');
                link.setAttribute('aria-expanded', String(isOpen));
            });
        });

        navLinks.querySelectorAll('.nav-submenu a').forEach(link => {
            link.addEventListener('click', () => {
                if (window.innerWidth <= 560) {
                    navbar.classList.remove('nav-open');
                    toggleButton.setAttribute('aria-expanded', 'false');
                    toggleButton.setAttribute('aria-label', 'Menü öffnen');

                    navLinks.querySelectorAll('.nav-item.is-open').forEach(item => {
                        item.classList.remove('is-open');
                        const parentLink = item.querySelector(':scope > .nav-link');
                        if (parentLink) parentLink.setAttribute('aria-expanded', 'false');
                    });
                }
            });
        });

        navLinks.querySelectorAll('.nav-item > .nav-link:not([aria-haspopup="true"])').forEach(link => {
            link.addEventListener('click', () => {
                if (window.innerWidth <= 560) {
                    navbar.classList.remove('nav-open');
                    toggleButton.setAttribute('aria-expanded', 'false');
                    toggleButton.setAttribute('aria-label', 'Menü öffnen');
                }
            });
        });

        document.addEventListener('click', event => {
            if (!navbar.contains(event.target)) {
                navLinks.querySelectorAll('.nav-item.is-open').forEach(item => {
                    item.classList.remove('is-open');
                    const link = item.querySelector(':scope > .nav-link');
                    if (link) link.setAttribute('aria-expanded', 'false');
                });
            }
        });

        document.addEventListener('keydown', event => {
            if (event.key === 'Escape') {
                navLinks.querySelectorAll('.nav-item.is-open').forEach(item => {
                    item.classList.remove('is-open');
                    const link = item.querySelector(':scope > .nav-link');
                    if (link) {
                        link.setAttribute('aria-expanded', 'false');
                        link.focus();
                    }
                });
            }
        });
    });
})();

// Alte lokale Login-Funktionen wurden entfernt.
// Die Anmeldung und der Logout werden durch Supabase geregelt.

function getExtraLeaders() {
    try {
        return JSON.parse(localStorage.getItem('jubla-extra-leaders') || '[]');
    } catch {
        return [];
    }
}

function normalizeLeader(data) {
    if (!data || !data.username) return null;

    return {
        username: String(data.username).trim(),
        email: data.email ? String(data.email).trim() : '',
        telephone: data.telephone ? String(data.telephone).trim() : '',
        picture: data.picture ? String(data.picture).trim() : '',
        role: data.role ? String(data.role).trim() : 'Leiterin / Leiter',
        ämtli: data.ämtli ? String(data.ämtli).trim() : ''
    };
}

function resolveLeaderImage(path) {
    if (!path) return '';
    if (/^https?:\/\//i.test(path) || path.startsWith('data:') || path.startsWith('/')) {
        return path;
    }
    if (path.startsWith('../')) return path;
    return `../${path}`;
}

function getLeaderInitials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'JB';
    return parts.slice(0, 2).map(part => part[0].toUpperCase()).join('');
}

const hiddenLeaderNames = new Set(['Max Oeschger']);

async function loadLeaders() {
    try {
        const response = await fetch('/leiter/users.json');
        if (!response.ok) throw new Error('Leiterliste konnte nicht geladen werden.');

        const users = await response.json();
        const baseLeaders = Array.isArray(users) ? users.map(normalizeLeader).filter(Boolean) : [];
        const extraLeaders = getExtraLeaders().map(normalizeLeader).filter(Boolean);

        const unique = new Map();

        [...baseLeaders, ...extraLeaders].forEach(leader => {
            const key = leader.username.toLowerCase();
            if (!unique.has(key)) unique.set(key, leader);
        });

        return [...unique.values()].filter(leader => !hiddenLeaderNames.has(leader.username));
    } catch {
        return getExtraLeaders()
            .map(normalizeLeader)
            .filter(Boolean)
            .filter(leader => !hiddenLeaderNames.has(leader.username));
    }
}

function isSchaarLeader(leader) {
    const role = leader && leader.role ? String(leader.role).toLowerCase() : '';
    return role.includes('schaar');
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function showLeaderModal(leader) {
    let overlay = document.querySelector('.leader-modal-overlay');

    if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'leader-modal-overlay';
        overlay.innerHTML = `
            <div class="leader-modal" role="dialog" aria-modal="true" aria-label="Leiter Kontakt">
                <button class="btn-close" aria-label="Schliessen">&times;</button>
                <div class="leader-modal-header">
                    <div class="leader-modal-avatar"></div>
                    <div>
                        <h4 class="leader-modal-name"></h4>
                        <p class="leader-role leader-modal-role"></p>
                        <p class="leader-ämtli leader-modal-ämtli"></p>
                    </div>
                </div>
                <div class="leader-modal-body">
                    <div class="leader-meta leader-modal-meta"></div>
                </div>
                <div class="leader-actions">
                    <button class="btn-close action-close">Schliessen</button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        overlay.addEventListener('click', event => {
            if (event.target === overlay) overlay.classList.remove('is-open');
        });

        overlay.querySelectorAll('.btn-close').forEach(button => {
            button.addEventListener('click', () => overlay.classList.remove('is-open'));
        });

        document.addEventListener('keydown', event => {
            if (event.key === 'Escape') overlay.classList.remove('is-open');
        });
    }

    overlay.querySelector('.leader-modal-name').textContent = leader.username;
    overlay.querySelector('.leader-modal-role').textContent = leader.role || '';
    const modalAmtli = overlay.querySelector('.leader-modal-ämtli');
    modalAmtli.textContent = leader.ämtli ? 'Ämtli: ' + leader.ämtli : '';
    modalAmtli.hidden = !leader.ämtli;

    const avatar = overlay.querySelector('.leader-modal-avatar');
    const meta = overlay.querySelector('.leader-modal-meta');

    meta.innerHTML = '';

    if (leader.email) {
        const p = document.createElement('p');
        p.innerHTML = '<strong>E-Mail:</strong> <a href="mailto:' +
            escapeHtml(leader.email) + '">' + escapeHtml(leader.email) + '</a>';
        meta.appendChild(p);
    }

    if (leader.telephone) {
        const p = document.createElement('p');
        p.innerHTML = '<strong>Telefon:</strong> <a href="tel:' +
            escapeHtml(leader.telephone) + '">' + escapeHtml(leader.telephone) + '</a>';
        meta.appendChild(p);
    }

    if (!leader.email && !leader.telephone) {
        meta.textContent = 'Keine Kontaktangaben hinterlegt.';
    }

    if (leader.picture) {
        avatar.innerHTML = '<img src="' + resolveLeaderImage(leader.picture) +
            '" alt="' + escapeHtml(leader.username) + '">';
    } else {
        avatar.textContent = getLeaderInitials(leader.username);
    }

    overlay.classList.add('is-open');
}

function createLeaderCard(leader) {
    const card = document.createElement('article');
    card.className = 'leader-card';

    const summary = document.createElement('div');
    summary.className = 'leader-summary';
    summary.setAttribute('role', 'button');
    summary.setAttribute('tabindex', '0');

    const avatar = document.createElement('div');
    avatar.className = 'leader-avatar';

    if (leader.picture) {
        const image = document.createElement('img');
        image.src = resolveLeaderImage(leader.picture);
        image.alt = leader.username;
        avatar.appendChild(image);
    } else {
        avatar.textContent = getLeaderInitials(leader.username);
    }

    const content = document.createElement('div');
    content.className = 'leader-content';

    const name = document.createElement('h3');
    name.textContent = leader.username;

    const role = document.createElement('p');
    role.className = 'leader-role';
    role.textContent = leader.role || 'Leiterin / Leiter';

    content.append(name, role);

    if (leader.ämtli) {
        const amtli = document.createElement('p');
        amtli.className = 'leader-ämtli';
        amtli.textContent = 'Ämtli: ' + leader.ämtli;
        content.appendChild(amtli);
    }

    const hint = document.createElement('p');
    hint.className = 'leader-toggle-hint';
    hint.textContent = 'Kontakt anzeigen';

    content.appendChild(hint);
    summary.append(avatar, content);

    summary.addEventListener('click', () => showLeaderModal(leader));
    summary.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            showLeaderModal(leader);
        }
    });

    card.appendChild(summary);
    return card;
}

function setStatus(message, type, element) {
    if (!element) return;
    element.textContent = message;
    element.classList.remove('success', 'error');
    if (type) element.classList.add(type);
}

function getLagerUploads() {
    try {
        const items = JSON.parse(localStorage.getItem('lager-uploads') || '[]');
        return Array.isArray(items) ? items : [];
    } catch {
        return [];
    }
}

async function loadLagerUploads() {
    const { data, error } = await supabaseClient
        .from('lager_uploads')
        .select('id, title, section, filename, storage_path, uploader, uploaded_at')
        .order('uploaded_at', { ascending: false });

    if (error) throw error;

    const bucket = supabaseClient.storage.from('lagerbilder');
    return (data || []).map(item => ({
        ...item,
        dataUrl: bucket.getPublicUrl(item.storage_path).data.publicUrl,
        downloadUrl: bucket.getPublicUrl(item.storage_path, { download: item.filename || true }).data.publicUrl,
        uploadedAt: new Date(item.uploaded_at).getTime()
    }));
}

function dataUrlToBlob(dataUrl) {
    const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) throw new Error('Ein gespeichertes Bild hat ein ungültiges Format.');

    const binary = atob(match[2]);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index);
    }

    return new Blob([bytes], { type: match[1] });
}

async function storeLagerImage({ file, title, section, filename, uploader, userId, legacyId }) {
    const randomId = window.crypto && window.crypto.randomUUID
        ? window.crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const storagePath = `${userId}/${randomId}`;
    const { error: uploadError } = await supabaseClient.storage
        .from('lagerbilder')
        .upload(storagePath, file, {
            cacheControl: '3600',
            contentType: file.type,
            upsert: false
        });

    if (uploadError) throw uploadError;

    const uploadRecord = {
        title,
        section,
        filename,
        storage_path: storagePath,
        uploader
    };
    if (legacyId) uploadRecord.legacy_id = legacyId;

    const { error: insertError } = await supabaseClient
        .from('lager_uploads')
        .insert(uploadRecord);

    if (insertError) {
        const { error: cleanupError } = await supabaseClient.storage
            .from('lagerbilder')
            .remove([storagePath]);
        if (cleanupError) console.error('Hochgeladenes Bild konnte nicht bereinigt werden:', cleanupError);
        throw insertError;
    }
}

function getCurrentUploaderName() {
    const currentUserElement = document.getElementById('current-user');
    const value = currentUserElement ? currentUserElement.textContent.trim() : '';
    return value || 'Leiter';
}

function renderLagerGallery(container, items, emptyMessage) {
    if (!container) return;

    container.innerHTML = '';

    if (!items.length) {
        const empty = document.createElement('p');
        empty.className = 'lager-empty';
        empty.textContent = emptyMessage;
        container.appendChild(empty);
        return;
    }

    const sorted = [...items].sort((a, b) => (b.uploadedAt || 0) - (a.uploadedAt || 0));

    sorted.slice(0, 4).forEach(item => {
        const card = document.createElement('div');
        card.className = 'homepage-lager-card';

        const image = document.createElement('img');
        image.src = item.dataUrl;
        image.alt = item.title || item.filename || 'Lagerbild';
        image.className = 'homepage-lager-image';

        const body = document.createElement('div');
        body.className = 'homepage-lager-body';

        const title = document.createElement('strong');
        title.textContent = item.title || 'Lagerbild';

        const meta = document.createElement('small');
        meta.textContent = item.uploader ? `hochgeladen von ${item.uploader}` : 'Lagerbild';

        const section = document.createElement('span');
        section.className = 'homepage-lager-section';
        section.textContent = item.section || 'Weitere Lagerbilder';

        const downloadLink = document.createElement('a');
        downloadLink.href = item.downloadUrl || item.dataUrl;
        downloadLink.download = item.filename || 'lagerbild.png';
        downloadLink.textContent = 'Herunterladen';
        downloadLink.className = 'homepage-lager-download';

        body.append(section, title, meta, downloadLink);
        card.append(image, body);
        container.appendChild(card);
    });
}

async function renderHomepageLagerGallery() {
    const container = document.getElementById('homepage-lager-gallery');
    if (!container) return;

    try {
        const items = await loadLagerUploads();
        renderLagerGallery(container, items, 'Noch keine Lagerbilder hochgeladen.');
    } catch (error) {
        console.error('Fehler beim Laden der Lagerbilder:', error);
        renderLagerGallery(container, [], 'Die Lagerbilder sind momentan nicht verfügbar.');
    }
}

async function renderLagerPage() {
    const gallery = document.getElementById('lager-gallery');
    const status = document.getElementById('lager-page-status');
    if (!gallery) return;

    try {
        const items = await loadLagerUploads();
        gallery.innerHTML = '';

        if (!items.length) {
            const empty = document.createElement('p');
            empty.className = 'lager-empty';
            empty.textContent = 'Noch keine Lagerbilder vorhanden.';
            gallery.appendChild(empty);
            return;
        }

        const sections = new Map();
        items.forEach(item => {
            const name = item.section || 'Weitere Lagerbilder';
            if (!sections.has(name)) sections.set(name, []);
            sections.get(name).push(item);
        });

        sections.forEach((sectionItems, name) => {
            const section = document.createElement('section');
            section.className = 'lager-gallery-section';

            const heading = document.createElement('div');
            heading.className = 'lager-section-heading';

            const title = document.createElement('h2');
            title.textContent = name;

            const count = document.createElement('span');
            count.className = 'lager-section-count';
            count.textContent = `${sectionItems.length} ${sectionItems.length === 1 ? 'Bild' : 'Bilder'}`;
            heading.append(title, count);

            const grid = document.createElement('div');
            grid.className = 'lager-photo-grid';

            sectionItems.forEach(item => {
                const card = document.createElement('article');
                card.className = 'lager-photo-card';

                const imageLink = document.createElement('a');
                imageLink.className = 'lager-photo-link';
                imageLink.href = item.dataUrl;
                imageLink.target = '_blank';
                imageLink.rel = 'noopener';
                imageLink.setAttribute('aria-label', `Bild öffnen: ${item.title || item.filename || 'Lagerbild'}`);

                const image = document.createElement('img');
                image.src = item.dataUrl;
                image.alt = item.title || item.filename || 'Lagerbild';
                image.loading = 'lazy';
                image.className = 'lager-photo';
                imageLink.appendChild(image);

                const details = document.createElement('div');
                details.className = 'lager-photo-details';

                const caption = document.createElement('h3');
                caption.textContent = item.title || 'Lagerbild';

                const uploader = document.createElement('p');
                uploader.className = 'lager-photo-uploader';
                uploader.textContent = item.uploader ? `Hochgeladen von ${item.uploader}` : 'JuBla Villmergen';

                const download = document.createElement('a');
                download.href = item.downloadUrl || item.dataUrl;
                download.download = item.filename || 'lagerbild';
                download.className = 'lager-download';
                download.textContent = 'Bild herunterladen';

                details.append(caption, uploader, download);
                card.append(imageLink, details);
                grid.appendChild(card);
            });

            section.append(heading, grid);
            gallery.appendChild(section);
        });
    } catch (error) {
        console.error('Fehler beim Laden der Lagerbilder:', error);
        if (status) {
            status.textContent = 'Die Lagerbilder konnten nicht geladen werden. Bitte prüfe die Supabase-Einrichtung.';
            status.classList.add('error');
        }
    }
}

async function renderLeaderGrid() {
    const grid = document.getElementById('leader-grid');
    if (!grid) return;

    try {
        const leaders = await loadLeaders();
        grid.innerHTML = '';

        if (!leaders.length) {
            grid.textContent = 'Noch keine Leiter eingetragen.';
            return;
        }

        const schaarLeaders = leaders.filter(isSchaarLeader);
        const schaarNames = new Set(schaarLeaders.map(leader => leader.username.toLowerCase()));
        const leadersWithAmtli = leaders.filter(leader =>
            !schaarNames.has(leader.username.toLowerCase()) && leader.ämtli
        );

        const groups = [
            { title: 'Scharleitung', leaders: schaarLeaders },
            { title: 'Leiter mit Ämtlis', leaders: leadersWithAmtli },
            { title: 'Weitere Leiter*innen', leaders: leaders.filter(leader =>
                !schaarNames.has(leader.username.toLowerCase()) && !leader.ämtli
            ) }
        ];

        groups.forEach(group => {
            if (!group.leaders.length) return;

            const section = document.createElement('div');
            section.className = 'leader-group';

            const heading = document.createElement('h3');
            heading.className = 'leader-group-title';
            heading.textContent = group.title;

            const list = document.createElement('div');
            list.className = 'leader-group-list';

            group.leaders.forEach(leader => list.appendChild(createLeaderCard(leader)));

            section.append(heading, list);
            grid.appendChild(section);
        });
    } catch {
        grid.textContent = 'Die Leiterliste konnte nicht geladen werden.';
    }
}

const addLeaderForm = document.getElementById('add-leiter-form');
const addLeaderStatus = document.getElementById('add-leiter-status');

if (addLeaderForm) {
    addLeaderForm.addEventListener('submit', async event => {
        event.preventDefault();
        setStatus(
            'Die bisherige Leiterverwaltung benötigt noch eine gemeinsame Datenbank-Anbindung.',
            'error',
            addLeaderStatus
        );
    });
}

function isPastEventDate(dateString) {
    if (!dateString || typeof dateString !== 'string') return false;
    const eventDate = new Date(dateString + 'T00:00:00');
    if (Number.isNaN(eventDate.getTime())) return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return eventDate < today;
}

function filterActiveEvents(events) {
    return (events || []).filter(event => !isPastEventDate(event && event.date));
}

function formatDate(dateString) {
    const date = new Date(dateString + 'T12:00:00');
    if (Number.isNaN(date.getTime())) return dateString;

    return new Intl.DateTimeFormat('de-CH', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    }).format(date);
}

async function loadEvents() {
    const { data, error } = await supabaseClient
        .from('events')
        .select('*')
        .order('date', { ascending: true });

    if (error) throw error;

    return data || [];
}

async function renderHomepageEvents() {
    const list = document.getElementById('homepage-events-list');
    if (!list) return;

    try {
        const events = await loadEvents();
        const upcoming = filterActiveEvents(events)
            .sort((a, b) => new Date(a.date) - new Date(b.date))
            .slice(0, 5);

        list.innerHTML = '';

        if (!upcoming.length) {
            list.innerHTML = '<li class="event-empty">Aktuell keine Anlässe verfügbar.</li>';
            return;
        }

        upcoming.forEach(event => {
            const item = document.createElement('li');
            item.className = 'event-item home-event-item';

            const date = document.createElement('span');
            date.className = 'event-date';
            date.textContent = formatDate(event.date);

            const wrap = document.createElement('div');
            wrap.className = 'event-text';

            const title = document.createElement('span');
            title.className = 'event-title';
            title.textContent = event.title;
            wrap.appendChild(title);

            if (event.info) {
                const info = document.createElement('small');
                info.className = 'event-info';
                info.textContent = event.info;
                wrap.appendChild(info);
            }

            item.append(date, wrap);
            list.appendChild(item);
        });
    } catch {
        list.innerHTML = '<li class="event-empty">Aktuell keine Anlässe verfügbar.</li>';
    }
}

renderHomepageEvents();
renderHomepageLagerGallery();
renderLagerPage();
renderLeaderGrid();


(function attachEventsFeature() {
    const newEventBtn = document.getElementById('new-event-btn');
    const newEventForm = document.getElementById('new-event-form');
    const titleInput = document.getElementById('event-title');
    const dateInput = document.getElementById('event-date');
    const infoInput = document.getElementById('event-info');
    const cancelBtn = document.getElementById('cancel-event-btn');
    const eventsList = document.getElementById('events-list');
    const statusEl = document.getElementById('events-status');

    if (!newEventForm) return;

    function setEventsStatus(message, type) {
        setStatus(message, type, statusEl);
    }

    function toggleForm(show) {
        newEventForm.classList.toggle('hidden', !show);
        newEventForm.setAttribute('aria-hidden', String(!show));

        if (show) titleInput.focus();
        else newEventForm.reset();
    }

    async function refreshEvents() {
        try {
            const events = await loadEvents();
            const activeEvents = filterActiveEvents(events);

            eventsList.innerHTML = '';

            if (!activeEvents.length) {
                eventsList.innerHTML = '<li>Aktuell keine Anlässe vorhanden.</li>';
            } else {
                activeEvents.forEach(event => {
                    const item = document.createElement('li');
                    item.className = 'event-item';

                    const title = document.createElement('strong');
                    title.textContent = event.title;

                    const date = document.createElement('span');
                    date.textContent = formatDate(event.date);

                    const info = document.createElement('p');
                    info.textContent = event.info;

                    item.append(title, date, info);
                    eventsList.appendChild(item);
                });
            }

            const upcomingCount = document.getElementById('upcoming-count');
            const totalEvents = document.getElementById('total-events');
            const nextEventName = document.getElementById('next-event-name');
            const nextEventDate = document.getElementById('next-event-date');

            if (upcomingCount) upcomingCount.textContent = activeEvents.length;
            if (totalEvents) totalEvents.textContent = events.length;

            if (activeEvents.length) {
                if (nextEventName) nextEventName.textContent = activeEvents[0].title;
                if (nextEventDate) nextEventDate.textContent = formatDate(activeEvents[0].date);
            } else {
                if (nextEventName) nextEventName.textContent = 'Keine';
                if (nextEventDate) nextEventDate.textContent = 'Noch kein Termin geplant';
            }
        } catch (error) {
            console.error('Fehler beim Laden der Anlässe:', error);
            setEventsStatus('Anlässe konnten nicht geladen werden: ' + error.message, 'error');
        }
    }

    if (newEventBtn) {
        newEventBtn.addEventListener('click', () => {
            toggleForm(true);
            setEventsStatus('', '');
        });
    }

    if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
            toggleForm(false);
            setEventsStatus('', '');
        });
    }

    newEventForm.addEventListener('submit', async event => {
        event.preventDefault();

        const payload = {
            title: titleInput.value.trim(),
            date: dateInput.value,
            info: infoInput.value.trim()
        };

        if (!payload.title || !payload.date || !payload.info) {
            setEventsStatus('Bitte alle Felder ausfüllen.', 'error');
            return;
        }

        const { data: { user }, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError || !user) {
            setEventsStatus('Du bist nicht angemeldet.', 'error');
            return;
        }

        const { error } = await supabaseClient
            .from('events')
            .insert({
                ...payload,
                created_by: user.id
            });

        if (error) {
            console.error('Fehler beim Speichern:', error);
            setEventsStatus('Fehler beim Speichern: ' + error.message, 'error');
            return;
        }

        setEventsStatus('Anlass erfolgreich gespeichert!', 'success');
        toggleForm(false);
        await refreshEvents();
    });

    refreshEvents();
})();

(function attachLagerUploadFeature() {
    const form = document.getElementById('lager-upload-form');
    if (!form) return;

    const statusEl = document.getElementById('lager-upload-status');
    const countEl = document.getElementById('lager-count');
    const fileInput = document.getElementById('lager-file');
    const titleInput = document.getElementById('lager-title');
    const sectionSelect = document.getElementById('lager-section');
    const newSectionGroup = document.getElementById('lager-new-section-group');
    const newSectionInput = document.getElementById('lager-new-section');
    const migrateButton = document.getElementById('lager-migrate-local');

    function updateSectionOptions(items, selectedSection) {
        const sections = [...new Set(items.map(item => item.section || 'Weitere Lagerbilder'))];
        if (!sections.length) sections.push('Allgemein');

        sectionSelect.innerHTML = '';
        sections.forEach(section => {
            const option = document.createElement('option');
            option.value = section;
            option.textContent = section;
            sectionSelect.appendChild(option);
        });

        const createOption = document.createElement('option');
        createOption.value = '__new__';
        createOption.textContent = '+ Neue Rubrik erstellen';
        sectionSelect.appendChild(createOption);

        sectionSelect.value = selectedSection && sections.includes(selectedSection)
            ? selectedSection
            : sections[0];
    }

    function toggleNewSectionField() {
        const creatingNewSection = sectionSelect.value === '__new__';
        newSectionGroup.classList.toggle('hidden', !creatingNewSection);
        newSectionInput.required = creatingNewSection;
        if (creatingNewSection) newSectionInput.focus();
    }

    async function updateCounter() {
        const items = await loadLagerUploads();
        if (countEl) countEl.textContent = String(items.length);
        updateSectionOptions(items, sectionSelect.value);
    };

    function updateMigrationButton() {
        const legacyItems = getLagerUploads();
        migrateButton.classList.toggle('hidden', !legacyItems.length);
        migrateButton.textContent = `Alte Browserbilder übernehmen (${legacyItems.length})`;
    }

    sectionSelect.addEventListener('change', toggleNewSectionField);
    updateMigrationButton();
    updateCounter()
        .then(toggleNewSectionField)
        .catch(error => {
            console.error('Fehler beim Laden der Lagerbilder:', error);
            setStatus('Rubriken konnten nicht geladen werden. Bitte prüfe die Supabase-Einrichtung.', 'error', statusEl);
        });

    form.addEventListener('submit', async event => {
        event.preventDefault();

        const file = fileInput && fileInput.files ? fileInput.files[0] : null;
        const title = titleInput ? titleInput.value.trim() : '';
        const requestedSection = sectionSelect.value === '__new__'
            ? newSectionInput.value.trim()
            : sectionSelect.value;

        if (!file) {
            setStatus('Bitte ein Bild auswählen.', 'error', statusEl);
            return;
        }

        if (!requestedSection) {
            setStatus('Bitte eine Rubrik auswählen oder erstellen.', 'error', statusEl);
            return;
        }

        if (!file.type.startsWith('image/')) {
            setStatus('Bitte nur Bilddateien hochladen.', 'error', statusEl);
            return;
        }

        try {
            setStatus('Bild wird hochgeladen...', '', statusEl);
            const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
            if (userError || !user) throw userError || new Error('Du bist nicht angemeldet.');

            const items = await loadLagerUploads();
            const matchingSection = items.find(item =>
                item.section.toLocaleLowerCase('de-CH') === requestedSection.toLocaleLowerCase('de-CH')
            );
            const section = matchingSection ? matchingSection.section : requestedSection;
            await storeLagerImage({
                file,
                title: title || file.name,
                section,
                filename: file.name,
                uploader: getCurrentUploaderName(),
                userId: user.id
            });

            form.reset();
            const updatedItems = await loadLagerUploads();
            updateSectionOptions(updatedItems, section);
            toggleNewSectionField();
            if (countEl) countEl.textContent = String(updatedItems.length);
            await renderHomepageLagerGallery();
            await renderLagerPage();
            setStatus('Bild erfolgreich hochgeladen und für Download verfügbar.', 'success', statusEl);
        } catch (error) {
            console.error('Fehler beim Upload:', error);
            setStatus('Fehler beim Hochladen: ' + error.message, 'error', statusEl);
        }
    });

    migrateButton.addEventListener('click', async () => {
        migrateButton.disabled = true;
        const legacyItems = getLagerUploads();

        try {
            const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
            if (userError || !user) throw userError || new Error('Du bist nicht angemeldet.');

            let migratedCount = 0;
            for (let index = 0; index < legacyItems.length; index += 1) {
                const item = legacyItems[index];
                const legacyId = String(item.id || `${item.filename || 'lagerbild'}-${item.uploadedAt || index}`);
                const { data: existing, error: lookupError } = await supabaseClient
                    .from('lager_uploads')
                    .select('id')
                    .eq('legacy_id', legacyId)
                    .maybeSingle();

                if (lookupError) throw lookupError;
                if (existing) continue;

                if (typeof item.dataUrl !== 'string') {
                    throw new Error(`Das Bild "${item.filename || item.title || index + 1}" ist nicht lesbar.`);
                }

                setStatus(`Alte Bilder werden übernommen (${index + 1} von ${legacyItems.length})...`, '', statusEl);
                await storeLagerImage({
                    file: dataUrlToBlob(item.dataUrl),
                    title: item.title || item.filename || 'Lagerbild',
                    section: item.section || 'Weitere Lagerbilder',
                    filename: item.filename || 'lagerbild',
                    uploader: item.uploader || getCurrentUploaderName(),
                    userId: user.id,
                    legacyId
                });
                migratedCount += 1;
            }

            localStorage.removeItem('lager-uploads');
            updateMigrationButton();
            const updatedItems = await loadLagerUploads();
            updateSectionOptions(updatedItems, sectionSelect.value);
            if (countEl) countEl.textContent = String(updatedItems.length);
            await renderHomepageLagerGallery();
            await renderLagerPage();
            setStatus(`${migratedCount} alte Bilder sind jetzt für alle sichtbar.`, 'success', statusEl);
        } catch (error) {
            console.error('Fehler beim Übernehmen alter Lagerbilder:', error);
            setStatus('Alte Bilder konnten nicht vollständig übernommen werden: ' + error.message, 'error', statusEl);
        } finally {
            migrateButton.disabled = false;
        }
    });
})();
