import { getCurrentLang } from '../../i18n/currentLang';
import { localizedField } from '../../i18n/localizedField';
import { dateLocale } from "../../i18n/dateLocale";
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useNavigate } from 'react-router-dom';
import './Dashboard.css';
import './learnerShell.css';
import { NAV_ROUTES } from '../../navRoutes';
import { safeRedirect } from '../../utils/safeRedirect';

// A fresh `[]` default would give the prop a new identity on every render and
// make the sync below look like a change every time.
const EMPTY_NOTIFICATIONS = [];
import { getLearnerMessages, markAllNotificationsRead, markNotificationRead, logoutUser, logoutAllDevices, unwrapApiData } from '../../api';
import { Bell, LogOut, Mail, Menu, Settings, User, X } from 'lucide-react';
import LogoutModal from './LogoutModal';
import UserMenu from '../common/UserMenu';
import { useI18n } from '../../i18n/useI18n';
import { L } from '../../i18n/useUiText';
import { usePreferences } from '../../preferences/PreferencesContext';
import { clickableProps } from '../../utils/a11y';

const Icon = {
  grid: <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>,
  briefcase: <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
  matrix: <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12h18M3 6h18M3 18h18"/></svg>,
  plus: <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>,
  folder: <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/></svg>,
  record: <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 2h9l3 3v17H6z"/><path d="M9 9h6M9 13h6M9 17h4"/></svg>,
  journey: <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 17c3-1 4-5 5-7s2-4 3-4"/></svg>,
  bolt: <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m13 2-9 12h7l-1 8 9-12h-7z"/></svg>,
  spark: <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v4M12 17v4M4.9 6.5l2.8 2.8M16.3 14.7l2.8 2.8M3 12h4M17 12h4M4.9 17.5l2.8-2.8M16.3 9.3l2.8-2.8"/><circle cx="12" cy="12" r="3"/></svg>,
  mentor: <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-5 6-5s6 1.7 6 5"/><path d="M16 5.5a3 3 0 0 1 0 5.8M18 15c1.8.7 3 2.1 3 5"/></svg>,
  talent: <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 20v-1.5a4.5 4.5 0 0 0-9 0V20"/><circle cx="11.5" cy="8" r="3.5"/><path d="M17 7a3 3 0 0 1 0 6M19 20v-1.5a4.5 4.5 0 0 0-2.5-4"/></svg>,
  search: <svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>,
  bell: <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 8a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6"/><path d="M9.5 20a2.5 2.5 0 0 0 5 0"/></svg>,
  support: <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a8 8 0 1 1-3.2-6.4"/><circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/></svg>,
  user: <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>,
  mail: <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>,
};

const NAV_ITEMS = [
  { key: 'dashboard', labelKey: 'nav.dashboard', icon: Icon.grid },
  { key: 'career-journey', labelKey: 'nav.careerJourney', icon: Icon.journey },
  { key: 'recommendations', labelKey: 'nav.recommendations', icon: Icon.spark },
  { key: 'roles', labelKey: 'nav.roles', icon: Icon.briefcase },
  { key: 'skill-matrix', labelKey: 'nav.skillMatrix', icon: Icon.matrix },
  { key: 'evidence', labelKey: 'nav.evidence', icon: Icon.plus },
  { key: 'projects', labelKey: 'nav.projects', icon: Icon.folder },
  { key: 'record', labelKey: 'nav.record', icon: Icon.record },
  { key: 'assistant', labelKey: 'nav.assistant', icon: Icon.bolt },
  { key: 'support', labelKey: 'nav.support', icon: Icon.support },
  { key: 'profile', labelKey: 'nav.profile', icon: Icon.user },
];

/*
 * The messages bell sits beside the notifications bell and behaves the same
 * way — a count and a popover — but it has one honest difference: a message
 * carries no read flag. The backend is read-only and never records that the
 * learner looked at it, and it must not start doing so, because that would be
 * a read receipt shown to the company.
 *
 * So "new" here means "arrived since you last opened the Messages page",
 * remembered on this device only. Nothing is written back to the server, and a
 * fresh device simply shows the messages it has not seen yet.
 */
const MESSAGES_SEEN_PREFIX = 'skillspan.messages.seenAt';

function messagesSeenKey(user) {
  return `${MESSAGES_SEEN_PREFIX}.${user?.id ?? user?.user_id ?? user?.email ?? 'me'}`;
}

// The marker lives in localStorage and is read through useSyncExternalStore.
// The map covers private mode, where writing fails and the badge would
// otherwise never clear.
const seenFallback = new Map();
const seenListeners = new Set();

function subscribeMessagesSeen(listener) {
  seenListeners.add(listener);
  return () => seenListeners.delete(listener);
}

function readMessagesSeenAt(key) {
  let stored = 0;
  try {
    stored = Number(window.localStorage.getItem(key)) || 0;
  } catch {
    // Storage blocked: the in-memory value below still works.
  }
  return Math.max(stored, seenFallback.get(key) || 0);
}

function writeMessagesSeen(key) {
  const now = Date.now();
  seenFallback.set(key, now);
  try {
    window.localStorage.setItem(key, String(now));
  } catch {
    // Private mode: the marker lasts until the next full page load.
  }
  seenListeners.forEach((listener) => listener());
}

function messageRows(payload) {
  const raw = unwrapApiData(payload);
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.data)) return raw.data;
  return [];
}

function messageWhen(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const minutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return L('just now');
  if (minutes < 60) return L('{n}m ago', { n: minutes });
  const hours = Math.round(minutes / 60);
  if (hours < 24) return L('{n}h ago', { n: hours });
  const days = Math.round(hours / 24);
  if (days < 7) return L('{n}d ago', { n: days });
  return date.toLocaleDateString(dateLocale(), { day: '2-digit', month: 'short' });
}

export default function AppLayout({
  active,
  onNavigate,
  user,
  avatarUrl = null,
  onLogout,
  readinessScore = 0,
  roleLabel = '',
  children,
  contentClassName = '',
  flushContent = false,
  notificationCount = 0,
  notifications = EMPTY_NOTIFICATIONS,
  supportWaiting = false,
  onRefreshNotifications,
}) {
  const { t } = useI18n();
  const { lang, setLang } = usePreferences();
  // The button names the language it switches to, written in that language.
  const otherLang = lang === 'ar' ? { code: 'en', name: 'English', short: 'EN' } : { code: 'ar', name: 'العربية', short: 'ع' };
  const navigate = useNavigate();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [localNotifications, setLocalNotifications] = useState(notifications);
  const [unreadCount, setUnreadCount] = useState(notificationCount);
  const [searchTerm, setSearchTerm] = useState('');

  // Company messages, shown in the top bar next to the notifications bell.
  const [messages, setMessages] = useState([]);
  const [messagesOpen, setMessagesOpen] = useState(false);
  const seenKey = messagesSeenKey(user);
  const messagesSeenAt = useSyncExternalStore(subscribeMessagesSeen, () => readMessagesSeenAt(seenKey));

  useEffect(() => {
    let alive = true;
    getLearnerMessages({ page: 1, perPage: 20 })
      .then((payload) => {
        if (alive) setMessages(messageRows(payload));
      })
      // A learner who is not allowed the inbox (or is offline) simply has no
      // badge. The bell still opens and explains itself.
      .catch(() => {
        if (alive) setMessages([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  const unseenMessages = messages.filter((m) => {
    const at = Date.parse(m?.created_at || '');
    return Number.isFinite(at) && at > messagesSeenAt;
  }).length;

  const markMessagesSeen = () => writeMessagesSeen(seenKey);

  // Reading the inbox is the thing that clears the badge. Doing it here rather
  // than inside MessagesView keeps one owner for the marker, and `active` is
  // already the prop that says which page is open.
  useEffect(() => {
    if (active === 'messages') writeMessagesSeen(seenKey);
  }, [active, seenKey]);

  // Logging out is destructive enough to deserve a confirmation: the button
  // sits right next to the user avatar in the top bar, and one stray click used
  // to end the session with no way back.
  const [logoutOpen, setLogoutOpen] = useState(false);

  // Phones only (see learnerShell.css): the sidebar is a drawer opened from the
  // top bar. While it is open the page behind it is inert and does not scroll.
  const [navOpen, setNavOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const navCloseRef = useRef(null);
  useEffect(() => {
    if (!navOpen) return undefined;
    const menuButton = menuButtonRef.current;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    const close = () => setNavOpen(false);
    const onKeyDown = (e) => { if (e.key === 'Escape') close(); };
    // Rotating or widening past the phone breakpoint brings the fixed sidebar
    // back, so the open state must not outlive the drawer.
    const wide = window.matchMedia?.('(min-width: 561px)');

    navCloseRef.current?.focus();
    root.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    wide?.addEventListener?.('change', close);
    return () => {
      root.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      wide?.removeEventListener?.('change', close);
      menuButton?.focus();
    };
  }, [navOpen]);
  const [logoutError, setLogoutError] = useState('');

  // Adopt a refreshed list from the shell. The old condition only copied the
  // very first payload (`localNotifications.length === 0`), so a second refresh
  // — a support reply, for instance — never reached the popover even though the
  // badge moved. Compared by signature, because the parent may hand over a new
  // array on every render.
  const incomingSignature = notifications.map((n) => `${n.id}:${n.is_read ? 1 : 0}`).join('|');
  const [appliedSignature, setAppliedSignature] = useState(incomingSignature);
  if (incomingSignature !== appliedSignature) {
    setAppliedSignature(incomingSignature);
    setLocalNotifications(notifications);
    setUnreadCount(notificationCount);
  }

  // A support reply is announced with the link `/support/requests/<id>`. The
  // Support view is one screen with the thread list inside it, so the id
  // collapses onto the nav key instead of becoming a dead route.
  const go = (key) => {
    setNavOpen(false);
    const raw = String(key ?? '');
    const supportReply = /^support\/requests\/\d+$/.exec(raw);
    onNavigate?.(supportReply ? 'support' : raw);
  };

  // Revoke the token server-side, then let the shell clear the local session
  // and navigate. A 401 means the token was already dead — same end state, so
  // it is not surfaced. Mirrors the flow already used on the landing page.
  const handleConfirmLogout = async () => {
    setLogoutError('');
    try {
      await logoutUser();
    } catch (err) {
      if (err?.status && err.status !== 401) {
        setLogoutError(err.message || 'Something went wrong while logging out. Please try again.');
        return;
      }
    }
    setLogoutOpen(false);
    onLogout?.();
  };

  const handleConfirmLogoutAllDevices = async () => {
    setLogoutError('');
    try {
      await logoutAllDevices();
    } catch (err) {
      if (err?.status && err.status !== 401) {
        setLogoutError(err.message || 'Something went wrong while logging out. Please try again.');
        return;
      }
    }
    setLogoutOpen(false);
    onLogout?.();
  };

  const handleSearchSubmit = (e) => {
    if (e.key === 'Enter' && searchTerm.trim()) {
      go(`projects?search=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setUnreadCount(0);
      setLocalNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      onRefreshNotifications?.();
    } catch {
      // Swallowed safely
    }
  };

  const handleNotificationClick = async (notif) => {
    try {
      if (!notif.is_read) {
        await markNotificationRead(notif.id);
        setUnreadCount((c) => Math.max(0, c - 1));
        setLocalNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n)));
      }
    } catch {
      // Ignore network error on read mark
    }
    setNotificationsOpen(false);
    if (notif.link) {
      const internalLink = safeRedirect(notif.link, null);
      if (internalLink) {
        const cleanKey = internalLink.replace(/^\//, '').split('?')[0];
        if (/^support\/requests\/\d+$/.test(cleanKey) || NAV_ROUTES[cleanKey]) {
          go(cleanKey);
        } else {
          navigate(internalLink);
        }
      } else {
        go('record');
      }
    } else {
      go('record');
    }
  };

  const isItemActive = (itemKey) => {
    if (active === itemKey) return true;
    if ((active === 'career-roles' || active === 'roles') && (itemKey === 'roles' || itemKey === 'career-roles')) return true;
    if (active === 'evidence' && itemKey === 'evidence') return true;
    if (active === 'record' && itemKey === 'record') return true;
    return false;
  };

  const displayName = user?.name || user?.full_name || t('projects.learner');

  // Entries of the account dropdown, in order. Log out is last, after a divider.
  const accountItems = [
    { key: 'profile', label: t('nav.profile'), Icon: User, onSelect: () => go('profile') },
    {
      key: 'messages',
      label: t('topbar.messages'),
      Icon: Mail,
      badge: unseenMessages,
      onSelect: () => {
        setNotificationsOpen(false);
        setMessagesOpen(true);
      },
    },
    {
      key: 'notifications',
      label: t('topbar.notifications'),
      Icon: Bell,
      badge: unreadCount,
      onSelect: () => {
        setMessagesOpen(false);
        setNotificationsOpen(true);
      },
    },
    { key: 'settings', label: t('topbar.settings'), Icon: Settings, onSelect: () => go('settings') },
    { key: 'logout', label: t('topbar.logout'), Icon: LogOut, danger: true, onSelect: () => setLogoutOpen(true) },
  ];

  return (
    <div className={`app-shell ls${navOpen ? ' is-nav-open' : ''}`}>
      <a className="a11y-skip-link" href="#main-content">{t('a11y.skipToContent')}</a>
      <aside className="app-sidebar" id="app-sidebar">
        <button type="button" className="app-sidebar-brand" onClick={() => go('dashboard')} aria-label="Go to dashboard">
          <img className="brand-icon" src="/image/logo.png" alt="SkillSpan logo" />
          <span><span className="white">Skill</span><span className="blue">Span</span></span>
        </button>
        <button
          ref={navCloseRef}
          type="button"
          className="app-nav-close"
          onClick={() => setNavOpen(false)}
          aria-label={t('topbar.closeMenu')}
        >
          <X size={20} aria-hidden="true" />
        </button>

        <nav className="app-nav" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`app-nav-item${isItemActive(item.key) ? ' active' : ''}`}
              onClick={() => go(item.key)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{t(item.labelKey)}</span>
              {/* Somebody replied in the support thread and is waiting for an
                  answer — visible without opening the bell. */}
              {item.key === 'support' && supportWaiting && (
                <span
                  className="ss-nav-waiting-dot"
                  role="img"
                  aria-label={t('topbar.supportWaiting')}
                />
              )}
            </button>
          ))}
        </nav>

        <div className="app-sidebar-footer" {...clickableProps(() => go('career-journey'))} style={{ cursor: 'pointer' }}>
          <div className="footer-label">{t('footer.readiness')}</div>
          {readinessScore == null
            ? <div className="footer-score footer-score-empty">—</div>
            : <div className="footer-score">{Number.isFinite(Number(readinessScore)) ? Math.round(Number(readinessScore)) : readinessScore}/100</div>}
          <div className="footer-role">{roleLabel || t('footer.careerProfile')}</div>
        </div>
      </aside>

      {navOpen && <div className="app-nav-backdrop" aria-hidden="true" onClick={() => setNavOpen(false)} />}

      <div className="app-main" inert={navOpen}>
        <header className="app-topbar">
          <button
            ref={menuButtonRef}
            type="button"
            className="app-menu-btn"
            onClick={() => {
              setNotificationsOpen(false);
              setMessagesOpen(false);
              setNavOpen(true);
            }}
            aria-label={t('topbar.openMenu')}
            aria-expanded={navOpen}
            aria-controls="app-sidebar"
          >
            <Menu size={20} aria-hidden="true" />
            {supportWaiting && <span className="ss-nav-waiting-dot" aria-hidden="true" />}
          </button>
          <div className="app-search">
            {Icon.search}
            <input
              aria-label={t('topbar.search')}
              placeholder={t('topbar.search')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleSearchSubmit}
            />
          </div>
          <div className="app-topbar-right">
            <button type="button" className="app-lang-top" lang={otherLang.code} aria-label={otherLang.name} title={otherLang.name} onClick={() => setLang(otherLang.code)}>
              <span className="app-lang-long">{otherLang.name}</span>
              <span className="app-lang-short">{otherLang.short}</span>
            </button>
            <button type="button" className="app-assistant-top" onClick={() => go('assistant')}>
              <span>{t('topbar.assistant')}</span>
            </button>

            <div className="app-account-wrap">
              <UserMenu
                name={displayName}
                role={roleLabel}
                avatarUrl={avatarUrl}
                items={accountItems}
                closeKey={active}
                menuLabel={t('topbar.accountMenu')}
                chipBadge={unreadCount + unseenMessages}
                onOpen={() => {
                  setNotificationsOpen(false);
                  setMessagesOpen(false);
                }}
              />
              {messagesOpen && (
                <div className="app-notification-popover app-message-popover" role="dialog" aria-label={t('topbar.messages')}>
                  <div className="notif-header">
                    <strong>{t('topbar.messages')}{unseenMessages > 0 ? ` (${unseenMessages})` : ''}</strong>
                  </div>
                  {messages.length > 0 ? (
                    <div className="notif-list" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                      {messages.slice(0, 5).map((m) => (
                        <div
                          key={m.id}
                          className={`notif-item${Date.parse(m.created_at || '') > messagesSeenAt ? ' unread' : ''}`}
                          onClick={() => {
                            setMessagesOpen(false);
                            markMessagesSeen();
                            go('messages');
                          }}
                        >
                          <div className="notif-title">{m?.from?.organization_name || t('topbar.messagesUnknownSender')}</div>
                          <div className="notif-body" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {m?.message || ''}
                          </div>
                          <div className="notif-time">{messageWhen(m.created_at)}</div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ margin: '8px 0', color: '#64748b', fontSize: '0.8rem' }}>{t('topbar.emptyMessages')}</p>
                  )}
                  <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px solid #f1f2f9' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setMessagesOpen(false);
                        markMessagesSeen();
                        go('messages');
                      }}
                    >
                      {t('topbar.openMessages')} →
                    </button>
                  </div>
                </div>
              )}
              {notificationsOpen && (
                <div className="app-notification-popover" role="dialog" aria-label={t('topbar.notifications')}>
                  <div className="notif-header">
                    <strong>{t('topbar.notifications')} ({unreadCount})</strong>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        style={{ background: 'transparent', border: 'none', color: '#4f46e5', fontSize: '0.72rem', cursor: 'pointer', padding: 0 }}
                      >
                        {t('topbar.markAllRead')}
                      </button>
                    )}
                  </div>
                  {localNotifications && localNotifications.length > 0 ? (
                    <div className="notif-list" style={{ maxHeight: '280px', overflowY: 'auto' }}>
                      {localNotifications.slice(0, 6).map((n) => (
                        <div
                          key={n.id}
                          className={`notif-item${!n.is_read ? ' unread' : ''}`}
                          {...clickableProps((() => handleNotificationClick(n)))}
                        >
                          <div className="notif-title" dir="auto">{localizedField(n, 'title', getCurrentLang()) || L('Notification')}</div>
                          <div className="notif-body" dir="auto">{localizedField(n, 'body', getCurrentLang())}</div>
                          {n.created_at && (
                            <div className="notif-time">{new Date(n.created_at).toLocaleDateString(dateLocale())}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ margin: '8px 0', color: '#64748b', fontSize: '0.8rem' }}>{t('topbar.emptyNotifications')}</p>
                  )}
                  <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px solid #f1f2f9', display: 'flex', justifyContent: 'space-between' }}>
                    <button type="button" onClick={() => { setNotificationsOpen(false); go('record'); }}>
                      Open My Record →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className={`app-content ${flushContent ? 'app-content-flush' : ''} ${contentClassName}`.trim()}>
          {children}
        </main>
      </div>

      <LogoutModal
        isOpen={logoutOpen}
        onClose={() => { setLogoutOpen(false); setLogoutError(''); }}
        onConfirm={handleConfirmLogout}
        onConfirmAllDevices={handleConfirmLogoutAllDevices}
        error={logoutError}
      />
    </div>
  );
}
