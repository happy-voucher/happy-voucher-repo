import type { AdminModel } from "../chwila-admin";
import { Fragment } from "react";
import { Asterisk } from "../../universe/graphics";
import { DashboardView } from "./dashboard-view";
import { VouchersView } from "./vouchers-view";
import { OrdersView } from "./orders-view";
import { CatalogView } from "./catalog-view";
import { BookingsView } from "./bookings-view";
import { SettlementsView } from "./settlements-view";
import { PartnersView } from "./partners-view";
import { SettingsView } from "./settings-view";
import { MessagesView } from "./messages-view";
import { AccountsView } from "./accounts-view";
import { ThemeSwitch } from "../../theme-switch";
export function AdminShell(model: AdminModel) {
  const {
    userName,
    userEmail,
    userInitials,
    openConnections,
    dataSourceLabel,
    cloudStatus,
    isApiSource,
    showSideOverlay,
    closeMobileNav,
    side,
    nav,
    toggleCollapse,
    openMobileNav,
    onGlobalSearch,
    globalQ,
    onGlobalQ,
    isWide,
    toggleNotif,
    notif,
    toggleProfile,
    profileOpen,
    goSettings,
    logout,
    isLoading,
    isError,
    loadError,
    apiNotice,
    reload,
    activeView,
  } = model;
  return (
    <>
      <div className="admin-layout flex [min-height:100vh] [background:var(--bg,#FAF7F2)] [color:var(--ink,#1D2A3F)]">
        {Boolean(showSideOverlay) && (
          <>
            <div
              onClick={closeMobileNav}
              className="fixed [inset:0] [z-index:60] [background:var(--overlay,rgba(24,33,48,.42))] [animation:fadeIn_.2s_ease]"
            ></div>
          </>
        )}

        <aside
          aria-label="Menu główne"
          className="admin-sidebar [top:0] [left:0] [z-index:70] [height:100dvh] flex-none [background:var(--side,#E6ECE5)] [color:var(--sideInk,#111B15)] flex flex-col [transition:width_.25s_ease,transform_.25s_ease] overflow-hidden"
          style={{ position: side.pos, width: side.w, transform: side.tf }}
        >
          <div className="admin-side-brand">
            <a
              href="/"
              className="admin-brand-link"
              aria-label="Happy-Voucher, strona główna"
            >
              {side.labels ? (
                <>
                  <span className="admin-brand-name">
                    Happy-Voucher
                    <Asterisk />
                  </span>
                  <span>admin</span>
                </>
              ) : (
                <Asterisk className="admin-brand-mark" />
              )}
            </a>
          </div>
          <nav className="flex-1 overflow-y-auto [padding:14px_12px] flex flex-col [gap:2px]">
            {(nav || []).map((n, nIndex) => (
              <Fragment key={nIndex}>
                <button
                  type="button"
                  onClick={n.onClick}
                  aria-current={n.current}
                  title={n.label}
                  className="relative flex items-center [gap:12px] [height:44px] [padding:0_12px] [border-radius:6px] border-0 [font-size:14px] cursor-pointer text-left whitespace-nowrap [transition:background_.15s,color_.15s] hover:[background:var(--sideAct,rgba(255,255,255,.09))] hover:text-white"
                  style={{
                    background: n.bg,
                    color: n.fg,
                    fontWeight: n.weight,
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="absolute [left:-12px] [top:10px] [bottom:10px] [width:3px] [border-radius:0_3px_3px_0]"
                    style={{ background: n.bar }}
                  ></span>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="flex-none"
                  >
                    <path d={n.icon}></path>
                  </svg>
                  {Boolean(side.labels) && (
                    <>
                      <span className="flex-1">{n.label}</span>
                    </>
                  )}
                  {Boolean(n.badge) && (
                    <>
                      <span
                        className="[top:6px] [left:30px] [min-width:20px] [height:20px] [padding:0_6px] rounded-full [background:var(--accent,#B4532F)] text-white [font-size:11px] [font-weight:650] flex items-center justify-center"
                        style={{ position: side.badgePos }}
                      >
                        {n.badge}
                      </span>
                    </>
                  )}
                </button>
              </Fragment>
            ))}
          </nav>
          <div className="[padding:12px] [border-top:1px_solid_var(--sideLine,rgba(255,255,255,.08))] flex-none">
            <button
              type="button"
              onClick={toggleCollapse}
              aria-label={side.collapseLabel}
              aria-expanded={side.labels}
              className="admin-side-collapse w-full flex items-center [gap:12px] [height:40px] [padding:0_12px] [border-radius:6px] border-0 [background:transparent] [color:var(--sideInk2,#AEB6C2)] [font-size:13px] font-semibold cursor-pointer whitespace-nowrap hover:[background:var(--sideAct,rgba(255,255,255,.09))]"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="flex-none [transition:transform_.25s]"
                style={{ transform: `rotate(${side.chevRot})` }}
              >
                <path d="M15 6l-6 6 6 6"></path>
              </svg>
              {Boolean(side.labels) && (
                <>
                  <span>Zwiń menu</span>
                </>
              )}
            </button>
          </div>
          <a
            href="/"
            aria-label="Przejdź na stronę główną"
            className="admin-side-link mx-3 mb-2 flex min-h-10 items-center gap-3 px-3"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
              className="shrink-0"
            >
              <path d="M14 4h6v6M20 4 10 14M10 4H4v16h16v-6" />
            </svg>
            {side.labels && <span>Strona główna</span>}
          </a>
          {side.labels && (
            <p className="admin-connection-status">
              <span>{dataSourceLabel}</span>
              {cloudStatus === "saving"
                ? isApiSource
                  ? "Zapis w API…"
                  : "Zapis w Firebase…"
                : cloudStatus === "error"
                  ? "Błąd zapisu. Odśwież panel"
                  : "Logowanie: Firebase Auth"}
            </p>
          )}
          <button
            type="button"
            onClick={openConnections}
            aria-label="Połączenia i źródło danych"
            className="admin-connections-button"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M8 7V3m8 4V3M6 7h12v4a6 6 0 0 1-12 0zm6 10v4" />
            </svg>
            {side.labels && "Połączenia"}
          </button>
        </aside>

        <div className="flex-1 min-w-0 flex flex-col">
          <header className="admin-toolbar sticky [top:0] [z-index:40] flex-none flex items-center [padding:0_clamp(16px,2.5vw,32px)] [background:var(--bgGlass,rgba(238,241,238,.94))] [backdrop-filter:blur(12px)] [border-bottom:1px_solid_var(--line,#D4DDD4)]">
            {Boolean(side.isDrawer) && (
              <>
                <button
                  type="button"
                  onClick={openMobileNav}
                  aria-label="Otwórz menu"
                  className="flex-none [width:40px] [height:40px] [border-radius:6px] [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] cursor-pointer flex items-center justify-center"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M4 7h16M4 12h16M4 17h10"></path>
                  </svg>
                </button>
              </>
            )}
            <form
              role="search"
              onSubmit={onGlobalSearch}
              className="flex-1 min-w-0 [max-width:520px] relative"
            >
              <label
                htmlFor="global-search"
                className="absolute [width:1px] [height:1px] overflow-hidden [clip:rect(0_0_0_0)]"
              >
                Szukaj vouchera po kodzie lub nazwisku
              </label>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
                className="absolute [left:14px] [top:12px] [color:var(--ink3,#687080)]"
              >
                <path d="M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM20 20l-4-4"></path>
              </svg>
              <input
                id="global-search"
                type="search"
                value={globalQ}
                onChange={onGlobalQ}
                placeholder="Szukaj vouchera: kod lub nazwisko"
                autoComplete="off"
                className="w-full [height:40px] rounded-full [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:0_48px_0_40px] outline-none focus-visible:[border-color:var(--ink,#1D2A3F)] focus-visible:[box-shadow:0_0_0_3px_var(--ring,rgba(29,42,63,.12))]"
              />
              {Boolean(isWide) && (
                <>
                  <kbd className="absolute [right:12px] [top:10px] [font:600_11px/1_'JetBrains_Mono',monospace] [padding:4px_6px] [border-radius:6px] [border:1px_solid_var(--line2,#DDD5C8)] [color:var(--ink3,#687080)] [background:var(--surface2,#F5F1EA)]">
                    /
                  </kbd>
                </>
              )}
            </form>
            <span className="flex-1"></span>
            <ThemeSwitch className="adm-theme-switch" />
            <div className="relative flex-none">
              <button
                type="button"
                onClick={toggleNotif}
                aria-label={notif.label}
                aria-expanded={notif.open}
                aria-haspopup="true"
                className="relative [width:40px] [height:40px] rounded-full [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] cursor-pointer flex items-center justify-center"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4"></path>
                </svg>
                {Boolean(notif.unread) && (
                  <>
                    <span className="absolute [top:-3px] [right:-3px] [min-width:18px] [height:18px] [padding:0_5px] rounded-full [background:var(--accent,#B4532F)] text-white [font-size:10px] [font-weight:650] flex items-center justify-center [border:2px_solid_var(--bg,#FAF7F2)]">
                      {notif.unread}
                    </span>
                  </>
                )}
              </button>
              {Boolean(notif.open) && (
                <>
                  <div
                    role="dialog"
                    aria-label="Powiadomienia"
                    className="absolute [right:0] [top:48px] [width:min(360px,calc(100vw_-_32px))] [background:var(--surface,#fff)] [border:1px_solid_var(--line,#ECE5DA)] [border-radius:6px] [box-shadow:0_24px_48px_-20px_rgba(24,33,48,.35)] overflow-hidden [animation:popIn_.18s_ease_both]"
                  >
                    <div className="[padding:14px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] flex justify-between items-center">
                      <span className="[font-weight:650] [font-size:15px]">
                        Powiadomienia
                      </span>
                      <span className="[font-size:12px] [color:var(--ink3,#687080)]">
                        {notif.countLabel}
                      </span>
                    </div>
                    <ul className="list-none m-0 [padding:6px] [max-height:360px] [overflow:auto]">
                      {(notif.items || []).map((it, itIndex) => (
                        <Fragment key={itIndex}>
                          <li>
                            <button
                              type="button"
                              onClick={it.onClick}
                              className="w-full flex [gap:12px] items-start [padding:10px] [border-radius:6px] border-0 [background:transparent] [color:var(--ink,#1D2A3F)] text-left cursor-pointer hover:[background:var(--surface2,#F5F1EA)]"
                            >
                              <span
                                className="flex-none [width:10px] [height:10px] rounded-full [margin-top:5px]"
                                style={{ background: it.dot }}
                              ></span>
                              <span className="flex-1 min-w-0">
                                <span className="block font-semibold [font-size:14px]">
                                  {it.title}
                                </span>
                                <span className="block [font-size:13px] [color:var(--ink2,#4F5868)] [margin-top:2px] [line-height:1.45]">
                                  {it.text}
                                </span>
                              </span>
                            </button>
                          </li>
                        </Fragment>
                      ))}
                    </ul>
                  </div>
                </>
              )}
            </div>
            <div className="relative flex-none">
              <button
                type="button"
                onClick={toggleProfile}
                aria-label="Menu użytkownika"
                aria-expanded={profileOpen}
                aria-haspopup="true"
                className="flex items-center [gap:10px] [height:40px] [padding:0_6px_0_4px] rounded-full [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className="[width:32px] [height:32px] rounded-full [background:var(--aBg,#E3ECDF)] [color:var(--aFg,#35553B)] flex items-center justify-center [font-weight:650] [font-size:12px]"
                >
                  {userInitials}
                </span>
                {Boolean(isWide) && (
                  <>
                    <span className="flex flex-col items-start [line-height:1.15] [padding-right:6px]">
                      <span className="font-semibold [font-size:13px]">
                        {userName}
                      </span>
                      <span className="[font-size:11px] [color:var(--ink3,#687080)]">
                        Administrator
                      </span>
                    </span>
                  </>
                )}
              </button>
              {Boolean(profileOpen) && (
                <>
                  <div
                    role="menu"
                    className="absolute [right:0] [top:48px] [width:220px] [background:var(--surface,#fff)] [border:1px_solid_var(--line,#ECE5DA)] [border-radius:6px] [box-shadow:0_24px_48px_-20px_rgba(24,33,48,.35)] [padding:6px] [animation:popIn_.18s_ease_both]"
                  >
                    <div className="[padding:10px_12px_12px] [border-bottom:1px_solid_var(--line,#ECE5DA)] [margin-bottom:6px]">
                      <div className="font-semibold">{userName}</div>
                      <div className="[font-size:12px] [color:var(--ink3,#687080)]">
                        {userEmail}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={goSettings}
                      className="w-full text-left [padding:10px_12px] [border-radius:6px] border-0 [background:transparent] [color:var(--ink,#1D2A3F)] cursor-pointer font-semibold hover:[background:var(--surface2,#F5F1EA)]"
                    >
                      Ustawienia
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={logout}
                      className="w-full text-left [padding:10px_12px] [border-radius:6px] border-0 [background:transparent] [color:var(--errFg,#8E2B22)] cursor-pointer font-semibold hover:[background:var(--surface2,#F5F1EA)]"
                    >
                      Wyloguj
                    </button>
                  </div>
                </>
              )}
            </div>
          </header>

          <main
            id="main"
            className="admin-main flex-1 w-full [max-width:1480px] [margin:0_auto] [padding:30px_clamp(16px,2.5vw,32px)_64px]"
          >
            {Boolean(isLoading) && (
              <>
                <div
                  aria-busy="true"
                  aria-label="Wczytywanie danych"
                  className="flex flex-col [gap:20px] [animation:pulse_1.4s_ease-in-out_infinite]"
                >
                  <div className="[width:220px] [height:38px] [border-radius:6px] [background:var(--surface2,#F5F1EA)]"></div>
                  <div className="grid [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))] [gap:16px]">
                    <div className="[height:124px] [border-radius:6px] [background:var(--surface,#fff)] [border:1px_solid_var(--line,#ECE5DA)]"></div>
                    <div className="[height:124px] [border-radius:6px] [background:var(--surface,#fff)] [border:1px_solid_var(--line,#ECE5DA)]"></div>
                    <div className="[height:124px] [border-radius:6px] [background:var(--surface,#fff)] [border:1px_solid_var(--line,#ECE5DA)]"></div>
                    <div className="[height:124px] [border-radius:6px] [background:var(--surface,#fff)] [border:1px_solid_var(--line,#ECE5DA)]"></div>
                  </div>
                  <div className="flex flex-wrap [gap:16px]">
                    <div className="[flex:2_1_480px] [height:320px] [border-radius:6px] [background:var(--surface,#fff)] [border:1px_solid_var(--line,#ECE5DA)]"></div>
                    <div className="[flex:1_1_280px] [height:320px] [border-radius:6px] [background:var(--surface,#fff)] [border:1px_solid_var(--line,#ECE5DA)]"></div>
                  </div>
                </div>
              </>
            )}

            {apiNotice && (
              <p
                role="status"
                className="mb-5 rounded-md bg-[var(--infBg)] p-4 text-sm text-[var(--infFg)]"
              >
                {apiNotice}
              </p>
            )}
            {Boolean(isError) && (
              <>
                <div
                  role="alert"
                  className="[max-width:560px] [margin:48px_auto] [background:var(--surface,#fff)] [border:1px_solid_var(--line,#ECE5DA)] [border-radius:6px] [padding:36px] flex flex-col items-center text-center [gap:12px]"
                >
                  <span
                    aria-hidden="true"
                    className="[width:56px] [height:56px] rounded-full [background:var(--errBg,#F6E0DD)] [color:var(--errFg,#8E2B22)] flex items-center justify-center [font-size:24px] [font-weight:650]"
                  >
                    !
                  </span>
                  <h1 className="m-0 admin-display font-normal [font-size:32px]">
                    Nie udało się pobrać danych
                  </h1>
                  <p className="m-0 [color:var(--ink2,#4F5868)] [line-height:1.6] [font-size:15px]">
                    {loadError ||
                      "Nie udało się połączyć z serwerem. Spróbuj ponownie za chwilę."}
                  </p>
                  <button
                    type="button"
                    onClick={reload}
                    className="[margin-top:8px] [height:44px] [padding:0_22px] rounded-full border-0 [background:var(--ink,#1D2A3F)] [color:var(--bg,#FAF7F2)] font-semibold cursor-pointer"
                  >
                    Spróbuj ponownie
                  </button>
                </div>
              </>
            )}

            <div key={activeView} className="admin-view">
              <DashboardView {...model} />

              <VouchersView {...model} />

              <OrdersView {...model} />

              <CatalogView {...model} />

              <BookingsView {...model} />

              <SettlementsView {...model} />

              <PartnersView {...model} />

              <MessagesView {...model} />

              <AccountsView {...model} />

              <SettingsView {...model} />
            </div>
          </main>
        </div>
      </div>
    </>
  );
}
