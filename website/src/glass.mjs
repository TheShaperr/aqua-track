/** The glass of the app icon. The water is moved by /glass.js */
export const glass = (label) => `
<svg class="glass" viewBox="150 60 800 900" role="img" aria-label="${label}">
  <defs>
    <linearGradient id="line" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#003f7a"/><stop offset="1" stop-color="#00274d"/>
    </linearGradient>
    <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#63caec"/><stop offset="1" stop-color="#52b5e4"/>
    </linearGradient>
    <linearGradient id="surface" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#36b0e3"/><stop offset="1" stop-color="#66cdee"/>
    </linearGradient>
    <linearGradient id="inside" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#cfe4f9"/>
    </linearGradient>
  </defs>
  <path fill="#8fb9e0" opacity=".55" d="M700 604c120 2 224 22 210 46-60 80-150 172-222 222-20 14-50 18-70 18z"/>
  <ellipse cx="512" cy="227" rx="270" ry="103" fill="url(#inside)"/>
  <path fill="url(#inside)" d="M242 227 332 830a180 69 0 0 0 360 0l90-603z"/>
  <path class="water" fill="url(#water)" d="M284.500 512 332 830a180 69 0 0 0 360 0L739.500 512z"/>
  <ellipse class="surface" cx="512" cy="512" rx="227.500" ry="87.600" fill="url(#surface)" stroke="url(#line)" stroke-width="23"/>
  <path fill="#fff" opacity=".5" d="M285 300 322 320 400 860 362 838zM268 288 276 294 356 832 350 822z"/>
  <g class="face" fill="none" stroke="#00274d" stroke-width="25" stroke-linecap="round">
    <g class="cheeks" fill="#ff8f9c" stroke="none"><ellipse cx="384" cy="746" rx="26" ry="16"/><ellipse cx="641" cy="746" rx="26" ry="16"/></g>
    <path d="M397 704a35.500 35.500 0 0 1 71 0"/>
    <path class="eye" d="M557 704a35.500 35.500 0 0 1 71 0"/>
    <path class="wink" d="M557 690h71"/>
    <path class="smile" fill="#00274d" stroke="none" d="M468 743h89a44.500 44.500 0 0 1-89 0z"/>
    <path class="thirsty" d="M480 764h64"/>
  </g>
  <path fill="none" stroke="url(#line)" stroke-width="23" stroke-linejoin="round" d="M242 227 332 830a180 69 0 0 0 360 0l90-603"/>
  <ellipse cx="512" cy="227" rx="270" ry="103" fill="none" stroke="url(#line)" stroke-width="23"/>
</svg>`;
