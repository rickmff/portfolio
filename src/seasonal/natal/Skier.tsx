/*
 * A squirrel in a Santa hat that skis across the bottom of the screen now and then. Inline SVG,
 * animated by CSS only (motion.css): the run across, a crouch-and-push bob, the tail and the hat's
 * pompom swinging, and puffs of snow off the skis. Click-through, hidden unless
 * <html data-holiday="natal">, and absent under prefers-reduced-motion.
 */

const INK = "#4a2c1a";

export function NatalSkier() {
  return (
    <div className="nt-skier" aria-hidden="true">
      <div className="nt-skier-run">
        <svg viewBox="0 0 150 112" className="nt-skier-svg" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="78" cy="104" rx="52" ry="3" fill="#000" opacity="0.07" />

          <g className="nt-puffs">
            <circle className="nt-puff" cx="26" cy="99" r="4" />
            <circle className="nt-puff" cx="30" cy="100" r="3" />
            <circle className="nt-puff" cx="22" cy="100" r="3.5" />
          </g>

          <g className="nt-skis">
            <path d="M10 100.5H120C127 100.5 131 98.5 133 94" stroke={INK} strokeWidth="4.2" />
            <path d="M10 100.5H120C127 100.5 131 98.5 133 94" stroke="#d8423a" strokeWidth="2.4" />
            <path d="M20 99.4h20M58 99.4h16" stroke="#f08a80" strokeWidth="0.9" />
          </g>

          <g className="nt-skier-body">
            <g className="nt-tail">
              <path
                d="M62 80C46 87 24 82 15 64 7 46 15 24 34 18 50 13 65 21 66 34 67 44 59 50 51 48 60 50 68 56 68 66L66 80Z"
                stroke={INK}
                strokeWidth="1.6"
                fill="#c4682f"
              />
              <path d="M58 77C44 81 28 75 22 61 17 48 22 32 35 26 46 22 57 27 58 35" stroke="#e7a464" strokeWidth="3.4" />
              <path d="M51 48C45 46 43 38 48 34" stroke={INK} strokeWidth="1.4" />
              <path d="M27 44c-3 5-2 11 1 15M38 24c-4 1-8 4-10 8M44 60c4 4 9 6 14 6" stroke="#8d4720" strokeWidth="1.2" opacity="0.5" />
            </g>

            <path d="M68 80 60 92 52 97" stroke={INK} strokeWidth="7.4" />
            <path d="M68 80 60 92 52 97" stroke="#9b5226" strokeWidth="5" />

            <path d="M96 70 72 104" stroke="#6b4a2b" strokeWidth="1.6" />
            <circle cx="74.5" cy="100.5" r="2.2" stroke="#6b4a2b" strokeWidth="1.2" />

            <path
              d="M57 80C52 66 60 52 74 49 88 46 98 56 96 69 94 80 82 86 70 86 63 86 59 84 57 80Z"
              fill="#c4682f"
              stroke={INK}
              strokeWidth="1.6"
            />
            <path d="M84 56C92 60 94 70 89 78 85 83 78 85 72 84 80 78 85 67 84 56Z" fill="#f4dcbc" />

            <path d="M74 80 86 90 80 98" stroke={INK} strokeWidth="7.6" />
            <path d="M74 80 86 90 80 98" stroke="#b55f2c" strokeWidth="5.2" />
            <path d="M78 98h9" stroke={INK} strokeWidth="4" />



            <g className="nt-head">
              <path
                d="M73 44C71 33 79 25 89 25 99 25 106 31 108 38 111 39 114 42 113 46 112 51 106 53 100 53 94 56 84 57 78 53 75 51 73 48 73 44Z"
                fill="#c4682f"
                stroke={INK}
                strokeWidth="1.6"
              />
              <path d="M98 44C103 43 110 44 112 47 110 51 104 52 99 51 96 50 95 46 98 44Z" fill="#f4dcbc" />
              <circle cx="112.6" cy="43.6" r="2" fill={INK} />
              <path d="M104 49.5c1.6 1.4 3.6 1.4 5 .4" stroke={INK} strokeWidth="1" />
              <circle cx="97" cy="38" r="2.6" fill={INK} />
              <circle cx="97.9" cy="37.1" r="0.9" fill="#fff" />
              <circle cx="93" cy="47" r="2.8" fill="#e8836f" opacity="0.45" />
              <g className="nt-hat">
                <path
                  d="M97 30C98 20 92 12 84 11 74 10 64 12 55 17 61 21 65 28 66 36Z"
                  fill="#d8423a"
                  stroke={INK}
                  strokeWidth="1.6"
                />
                <path d="M90 18C86 15 80 14 74 15" stroke="#ef6a5f" strokeWidth="1.8" opacity="0.85" />
                <path
                  d="M64 35C72 28 86 25 98 29 100 30 100 34 98 35 87 32 75 34 67 40 64 40 62 37 64 35Z"
                  fill="#fff"
                  stroke={INK}
                  strokeWidth="1.4"
                />
                <g className="nt-pom">
                  <circle cx="53" cy="18" r="5" fill="#fff" stroke={INK} strokeWidth="1.4" />
                  <path d="M50 20c1.4 1.2 3.6 1.4 5.4.4" stroke="#d9dde2" strokeWidth="1.2" />
                </g>
              </g>
            </g>

            <g className="nt-scarf">
              <path d="M79 53C72 50 66 47 59 49M79 54C72 56 66 59 60 59" stroke={INK} strokeWidth="5" />
              <path d="M79 53C72 50 66 47 59 49M79 54C72 56 66 59 60 59" stroke="#2f6f4f" strokeWidth="3" />
            </g>
            <path d="M75 50C79 56 87 59 95 57" stroke={INK} strokeWidth="6" />
            <path d="M75 50C79 56 87 59 95 57" stroke="#2f6f4f" strokeWidth="4" />
            <path d="M77 52C81 56 86 57 91 57" stroke="#4a9a70" strokeWidth="1" />

            <path d="M80 64 97 70" stroke={INK} strokeWidth="6.4" />
            <path d="M80 64 97 70" stroke="#b55f2c" strokeWidth="4" />
            <path d="M101 66 82 104" stroke="#6b4a2b" strokeWidth="1.6" />
            <circle cx="84" cy="100.4" r="2.2" stroke="#6b4a2b" strokeWidth="1.2" />
            <circle cx="98" cy="70" r="3.2" fill="#2f6f4f" stroke={INK} strokeWidth="1.2" />
          </g>
        </svg>
      </div>
    </div>
  );
}
