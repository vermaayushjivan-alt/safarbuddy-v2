// ROOT PATH: src/components/layout/AppSplash.tsx
// SPLASH-01 — animated launch screen for the INSTALLED app (PWA).
//
// Shows once per app launch, only when the site runs as an installed app
// (display-mode: standalone). Normal website visitors — including ad traffic —
// never see it, so it cannot slow down landing pages or hurt SEO.
//
// How it is switched on: a tiny script in the root layout adds the class
// `chalfirr-splash-on` to <html> BEFORE first paint (installed app + not yet
// shown this session). Until that class exists the overlay is display:none.
// The exit is pure CSS (a delayed fade), so the overlay can never get stuck
// even if JavaScript fails. Server component — no client JS of its own.

const WORD = 'Chalfirr';
const SPLIT = 4; // "Chal" navy + "firr" orange, same as the header wordmark

const css = `
#chalfirr-splash{position:fixed;inset:0;z-index:2147483000;display:none;flex-direction:column;align-items:center;justify-content:center;background:#fbf9f4;}
html.chalfirr-splash-on #chalfirr-splash{display:flex;animation:sp-exit .45s ease 2.1s forwards;}
@keyframes sp-exit{from{opacity:1;visibility:visible;}to{opacity:0;visibility:hidden;}}
#chalfirr-splash .sp-mark{width:168px;height:168px;overflow:visible;}
#chalfirr-splash .sp-badge{transform-box:fill-box;transform-origin:center;opacity:0;animation:sp-pop .45s cubic-bezier(.2,.8,.2,1) .05s forwards;}
@keyframes sp-pop{from{opacity:0;transform:scale(.7);}to{opacity:1;transform:scale(1);}}
#chalfirr-splash .sp-route{stroke-dasharray:1;stroke-dashoffset:1;animation:sp-draw .7s ease-in-out .35s forwards;}
@keyframes sp-draw{to{stroke-dashoffset:0;}}
#chalfirr-splash .sp-start{transform-box:fill-box;transform-origin:center;opacity:0;animation:sp-pop .3s ease-out .3s forwards;}
#chalfirr-splash .sp-pin{transform-box:fill-box;transform-origin:50% 100%;opacity:0;animation:sp-drop .5s cubic-bezier(.3,1.4,.5,1) .9s forwards;}
@keyframes sp-drop{0%{opacity:0;transform:translateY(-70px) scale(.9);}60%{opacity:1;}100%{opacity:1;transform:translateY(0) scale(1);}}
#chalfirr-splash .sp-ripple{transform-box:fill-box;transform-origin:center;opacity:0;animation:sp-ring 1.1s ease-out 1.3s 2;}
@keyframes sp-ring{0%{opacity:.8;transform:scale(.5);}100%{opacity:0;transform:scale(1.9);}}
#chalfirr-splash .sp-word{margin-top:22px;display:flex;font-size:40px;font-weight:700;letter-spacing:-.02em;line-height:1;}
#chalfirr-splash .sp-letter{display:inline-block;opacity:0;transform:translateY(14px);animation:sp-rise .4s ease-out forwards;}
@keyframes sp-rise{to{opacity:1;transform:none;}}
#chalfirr-splash .sp-tag{margin-top:12px;font-size:13px;letter-spacing:.02em;color:rgba(11,47,92,.55);opacity:0;animation:sp-fade .5s ease-out 1.5s forwards;}
@keyframes sp-fade{to{opacity:1;}}
@media (prefers-reduced-motion:reduce){
  html.chalfirr-splash-on #chalfirr-splash{animation-delay:.9s;}
  #chalfirr-splash .sp-badge,#chalfirr-splash .sp-start,#chalfirr-splash .sp-pin,#chalfirr-splash .sp-letter,#chalfirr-splash .sp-tag{animation:none;opacity:1;transform:none;}
  #chalfirr-splash .sp-route{animation:none;stroke-dashoffset:0;}
  #chalfirr-splash .sp-ripple{display:none;}
}
`;

/** Runs before first paint (see layout). Standalone app + first time this session. */
export const SPLASH_FLAG_SCRIPT = `(function(){try{var s=window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;if(s&&!sessionStorage.getItem('chalfirr_splash')){sessionStorage.setItem('chalfirr_splash','1');document.documentElement.classList.add('chalfirr-splash-on');}}catch(e){}})();`;

export default function AppSplash() {
  return (
    <div id="chalfirr-splash" aria-hidden="true">
      <style dangerouslySetInnerHTML={{ __html: css }} />

      <svg className="sp-mark" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="sp-bg" x1="0.15" y1="0" x2="0.85" y2="1">
            <stop offset="0" stopColor="#1b4f8c" />
            <stop offset="1" stopColor="#0a2a55" />
          </linearGradient>
          <radialGradient id="sp-glow" cx="0.3" cy="0.2" r="0.75">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.22" />
            <stop offset="0.6" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="sp-route" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#ff6a2b" />
            <stop offset="1" stopColor="#ffa267" />
          </linearGradient>
          <linearGradient id="sp-pin" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#efe6d6" />
          </linearGradient>
          <radialGradient id="sp-dot" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#ff9a5c" />
            <stop offset="1" stopColor="#ff5f1f" />
          </radialGradient>
          <filter id="sp-sh" x="-30%" y="-30%" width="160%" height="170%">
            <feDropShadow dx="0" dy="7" stdDeviation="7" floodColor="#04142b" floodOpacity="0.45" />
          </filter>
        </defs>

        <g className="sp-badge">
          <circle cx="256" cy="256" r="256" fill="url(#sp-bg)" />
          <circle cx="256" cy="256" r="256" fill="url(#sp-glow)" />
          <circle cx="256" cy="256" r="238" fill="none" stroke="#ffffff" strokeOpacity="0.1" strokeWidth="3" />
        </g>

        <ellipse cx="301" cy="248" rx="42" ry="11" fill="none" stroke="#ff8a4d" strokeOpacity="0.45" strokeWidth="2.5" />
        <ellipse className="sp-ripple" cx="301" cy="248" rx="42" ry="11" fill="none" stroke="#ff8a4d" strokeWidth="3" />

        <path
          className="sp-route"
          pathLength={1}
          d="M 144 376 C 150 348 172 330 210 314 C 252 296 296 292 300 250"
          fill="none"
          stroke="url(#sp-route)"
          strokeWidth="14"
          strokeLinecap="round"
        />

        <g className="sp-start">
          <circle cx="144" cy="378" r="27" fill="#ffffff" fillOpacity="0.14" />
          <circle cx="144" cy="378" r="16" fill="#ffffff" />
        </g>

        <g transform="translate(301.5 246)">
          <g className="sp-pin" filter="url(#sp-sh)">
            <path d="M0 0 C-8 -10 -66 -50 -66 -104 A66 66 0 1 1 66 -104 C66 -50 8 -10 0 0 Z" fill="url(#sp-pin)" />
            <circle cx="0" cy="-104" r="31" fill="url(#sp-dot)" />
            <circle cx="-9" cy="-114" r="8" fill="#ffffff" fillOpacity="0.35" />
          </g>
        </g>
      </svg>

      <div className="sp-word">
        {WORD.split('').map((ch, i) => (
          <span
            key={i}
            className="sp-letter"
            style={{
              color: i < SPLIT ? '#0b2f5c' : '#ff6a2b',
              animationDelay: `${1 + i * 0.05}s`,
            }}
          >
            {ch}
          </span>
        ))}
      </div>
      <div className="sp-tag">Your Travel Companion</div>
    </div>
  );
}
