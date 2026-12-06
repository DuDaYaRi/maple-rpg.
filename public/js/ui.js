'use strict';

/* ============================================================
   단풍 RPG — HUD / 미니맵 / 창 UI
   ============================================================ */

const ICON_SVG = {
  sword_wood: `<svg viewBox="0 0 32 32"><g transform="rotate(38 16 16)"><rect x="14" y="3" width="4" height="16" fill="#c9a06a"/><rect x="15.6" y="3" width="1.4" height="16" fill="#9c7742"/><rect x="11.5" y="18" width="9" height="2.6" rx="1" fill="#8a5a2b"/><rect x="14.2" y="20.4" width="3.6" height="7.6" rx="1.2" fill="#6b3b1f"/></g></svg>`,
  sword_steel: `<svg viewBox="0 0 32 32"><g transform="rotate(38 16 16)"><rect x="14" y="2" width="4" height="18" fill="#eef6ff"/><rect x="15.6" y="2" width="1.4" height="18" fill="#9fbdd8"/><rect x="11" y="19.5" width="10" height="2.8" rx="1" fill="#c9a24a"/><rect x="14.2" y="22" width="3.6" height="7" rx="1.2" fill="#5b3b20"/></g></svg>`,
  sword_flame: `<svg viewBox="0 0 32 32"><g transform="rotate(38 16 16)"><rect x="13" y="1" width="6" height="19" rx="1" fill="#e0662e" opacity=".55"/><rect x="14" y="2" width="4" height="18" fill="#ffd9a0"/><rect x="15.6" y="2" width="1.6" height="18" fill="#e0662e"/><rect x="10.5" y="19.5" width="11" height="3" rx="1" fill="#7a2a1a"/><rect x="14.2" y="22.2" width="3.6" height="7" rx="1.2" fill="#3a1a12"/></g></svg>`,
  bow_hunter: `<svg viewBox="0 0 32 32"><path d="M9 3 Q26 16 9 29" fill="none" stroke="#a8733e" stroke-width="4" stroke-linecap="round"/><path d="M9 4 L22 16 L9 28" fill="none" stroke="#e5c99c" stroke-width="1.4"/><path d="M9 16 H26 M26 16 L21 12 M26 16 L21 20" fill="none" stroke="#714523" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="7" y="12" width="4" height="8" rx="1" fill="#68401f"/></svg>`,
  bow_wind: `<svg viewBox="0 0 32 32"><path d="M8 2 Q29 16 8 30" fill="none" stroke="#60402b" stroke-width="4.2" stroke-linecap="round"/><path d="M8 3 L24 16 L8 29" fill="none" stroke="#c08a52" stroke-width="1.6"/><path d="M7 16 H28 M28 16 L23 12 M28 16 L23 20" fill="none" stroke="#49301f" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 9 L17 11 M13 23 L18 21" stroke="#e7bd7a" stroke-width="1.3"/></svg>`,
  bow_star: `<svg viewBox="0 0 32 32"><path d="M8 2 Q29 16 8 30" fill="none" stroke="#777b9d" stroke-width="4.2" stroke-linecap="round"/><path d="M8 3 L24 16 L8 29" fill="none" stroke="#e6e8f5" stroke-width="1.6"/><path d="M6 16 H28 M28 16 L23 12 M28 16 L23 20" fill="none" stroke="#9992bd" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 5 L17.5 9 L21.5 10.5 L17.5 12 L16 16 L14.5 12 L10.5 10.5 L14.5 9 Z" fill="#f1e8ff"/><circle cx="15.8" cy="10.5" r="1.5" fill="#b8a1ed"/></svg>`,
  staff_train: `<svg viewBox="0 0 32 32"><path d="M9 28 L21 7" stroke="#79502e" stroke-width="4.2" stroke-linecap="round"/><path d="M11 27 L22 8" stroke="#c59559" stroke-width="1.4" stroke-linecap="round"/><path d="M16 5 Q20 1 24 5 Q28 9 24 13 Q20 16 16 12 Q12 9 16 5 Z" fill="#78c66f" stroke="#477b3d" stroke-width="1.5"/><path d="M19 7 Q22 5 24 7" fill="none" stroke="#d9ffd0" stroke-width="1.4"/></svg>`,
  staff_maple: `<svg viewBox="0 0 32 32"><path d="M9 28 L21 7" stroke="#7b4a2d" stroke-width="4.2" stroke-linecap="round"/><path d="M11 27 L22 8" stroke="#d28d50" stroke-width="1.4" stroke-linecap="round"/><path d="M20 2 L22 5 L26 4 L25 8 L28 10 L24 12 L24 16 L20 14 L17 17 L16 13 L12 12 L15 9 L14 5 L18 7 Z" fill="#e85739" stroke="#9f3328" stroke-width="1.2"/><circle cx="20" cy="9" r="2" fill="#ffcf6a"/></svg>`,
  staff_star: `<svg viewBox="0 0 32 32"><path d="M8 29 L21 7" stroke="#51456f" stroke-width="4.5" stroke-linecap="round"/><path d="M10 28 L22 8" stroke="#c3a8ef" stroke-width="1.5" stroke-linecap="round"/><path d="M18 2 L21 5 L25 4 L25 8 L29 10 L25 13 L26 17 L21 15 L17 18 L16 13 L11 11 L15 8 L14 4 Z" fill="#a27de2" stroke="#64518e" stroke-width="1.4"/><path d="M19 6 L21 8 L24 8 L22 10 L22 13 L20 11 L17 12 L18 9 Z" fill="#f8eeff"/><circle cx="22" cy="10" r="2.2" fill="#e7d6ff"/></svg>`,
  hat_maple: `<svg viewBox="0 0 32 32"><path d="M16 3 L20 8 L27 6 L24 13 H8 L5 6 L12 8 Z" fill="#c8402c"/><rect x="6" y="13" width="20" height="5" rx="2.4" fill="#d2432b"/><rect x="6" y="13" width="20" height="1.7" fill="#f0714a"/><rect x="15" y="17" width="2" height="4" fill="#7d4a1e"/></svg>`,
  hat_mushroom: `<svg viewBox="0 0 32 32"><ellipse cx="16" cy="14" rx="12" ry="8" fill="#e07a2a"/><ellipse cx="16" cy="12" rx="9" ry="5" fill="#f09030"/><circle cx="11" cy="12" r="1.9" fill="#fff4dd"/><circle cx="21" cy="10" r="1.6" fill="#fff4dd"/><circle cx="16" cy="16" r="1.7" fill="#fff4dd"/><rect x="12" y="20" width="8" height="7" rx="2.4" fill="#f6e3b8"/></svg>`,
  hat_crown: `<svg viewBox="0 0 32 32"><path d="M5 23 L5 8 L10.5 14 L16 5 L21.5 14 L27 8 L27 23 Z" fill="#e2b03a"/><rect x="5" y="21.5" width="22" height="5" rx="1.6" fill="#c98a12"/><circle cx="16" cy="12" r="1.9" fill="#ff5a6e"/><circle cx="10" cy="18" r="1.4" fill="#5cd0ff"/><circle cx="22" cy="18" r="1.4" fill="#5cd0ff"/></svg>`,
  sword_pearl: `<svg viewBox="0 0 32 32"><g transform="rotate(38 16 16)"><rect x="13" y="1" width="6" height="19" rx="1" fill="#bff2ff" opacity=".45"/><rect x="14" y="2" width="4" height="18" fill="#f4ffff"/><rect x="15.6" y="2" width="1.4" height="18" fill="#a6d8ea"/><rect x="10.5" y="19.5" width="11" height="3" rx="1" fill="#c9a24a"/><rect x="14.2" y="22.2" width="3.6" height="7" rx="1.2" fill="#2f5f6a"/><circle cx="16" cy="21" r="1.8" fill="#e8fbff"/></g></svg>`,
  hat_guardian: `<svg viewBox="0 0 32 32"><path d="M4 22 Q16 10 28 22 L28 25 H4 Z" fill="#1f4e4a"/><path d="M6 20 Q16 11 26 20 L26 15 Q16 7 6 15 Z" fill="#2f7a6e"/><path d="M7 14 Q16 8 25 14 L25 12 Q16 6 7 12 Z" fill="#43a08e"/><path d="M12 9 L14.6 4 L17 9 L21 7.4 L19.4 11.4 H10.6 L9 7.4 Z" fill="#c8402c"/><circle cx="16" cy="20" r="2.6" fill="#ffffff"/><circle cx="16" cy="20" r="1.4" fill="#cfeef8"/></svg>`,
  dish_fish: `<svg viewBox="0 0 32 32"><ellipse cx="15" cy="17" rx="10" ry="6.5" fill="#c9772a"/><ellipse cx="15" cy="15.5" rx="8" ry="4.6" fill="#e39a4a"/><path d="M24 17 L30 11.5 L30 22.5 Z" fill="#a85a1e"/><circle cx="10.5" cy="15" r="1.5" fill="#3a1e0c"/><path d="M5 24 H27" stroke="#8a8f96" stroke-width="2.2" stroke-linecap="round"/><path d="M9 11 q4 -3 8 0" stroke="#ffe0a8" stroke-width="1.4" fill="none"/></svg>`,
  dish_stew: `<svg viewBox="0 0 32 32"><path d="M5 15 H27 L24 25 Q23 27 21 27 H11 Q9 27 8 25 Z" fill="#8a6238"/><rect x="4" y="12.5" width="24" height="3.4" rx="1.7" fill="#c99a5e"/><ellipse cx="16" cy="13.6" rx="10" ry="2.6" fill="#e8a24a"/><circle cx="12" cy="10" r="2.2" fill="#c9772a"/><circle cx="19" cy="8.4" r="1.7" fill="#ffb45a"/><path d="M11 5 q2 -3 0 -4" stroke="#fff0d0" stroke-width="1.4" fill="none" opacity=".7"/><path d="M20 5 q2 -3 0 -4" stroke="#fff0d0" stroke-width="1.4" fill="none" opacity=".6"/></svg>`,
  dish_sashimi: `<svg viewBox="0 0 32 32"><ellipse cx="16" cy="21" rx="13" ry="5" fill="#dfe7ee"/><ellipse cx="16" cy="20" rx="10" ry="3.4" fill="#ffffff" opacity=".85"/><rect x="8" y="13" width="7" height="5" rx="1.4" fill="#ffd24a" transform="rotate(-10 11 15)"/><rect x="15" y="12" width="7" height="5" rx="1.4" fill="#ffe06a" transform="rotate(8 18 14)"/><rect x="12" y="16.5" width="6" height="4" rx="1.2" fill="#fff0a0"/><circle cx="22" cy="16" r="1.6" fill="#7fe07a"/><circle cx="9.5" cy="18" r="1.4" fill="#7fe07a"/></svg>`,
  potion_hp: `<svg viewBox="0 0 32 32"><rect x="13" y="3" width="6" height="4" fill="#cfd8e2"/><rect x="11.5" y="2" width="9" height="3" rx="1" fill="#8a94a3"/><rect x="9" y="7" width="14" height="20" rx="5" fill="#b32438"/><rect x="10.5" y="9" width="11" height="16" rx="4" fill="#ff5c6e"/><rect x="12" y="11" width="3.4" height="6" rx="1.6" fill="#ffffff" opacity=".75"/></svg>`,
  potion_mp: `<svg viewBox="0 0 32 32"><rect x="13" y="3" width="6" height="4" fill="#cfd8e2"/><rect x="11.5" y="2" width="9" height="3" rx="1" fill="#8a94a3"/><rect x="9" y="7" width="14" height="20" rx="5" fill="#2456a8"/><rect x="10.5" y="9" width="11" height="16" rx="4" fill="#5ca8ff"/><rect x="12" y="11" width="3.4" height="6" rx="1.6" fill="#ffffff" opacity=".75"/></svg>`,
  mat_herb: `<svg viewBox="0 0 32 32"><rect x="15" y="14" width="2" height="15" fill="#3f8f45"/><path d="M16 18 C10 16 6 12 6 8 C12 9 16 12 16 18 Z" fill="#8fe08a"/><path d="M16 15 C22 13 26 9 26 5 C20 6 16 9 16 15 Z" fill="#6fce6a"/><path d="M16 24 C11 22 8 19 8 16 C13 17 16 19 16 24 Z" fill="#5bb85c"/></svg>`,
  mat_berry: `<svg viewBox="0 0 32 32"><rect x="15" y="12" width="2" height="17" fill="#7a4a24"/><path d="M16 14 C11 13 8 10 8 7 C13 8 16 10 16 14 Z" fill="#3f9a52"/><circle cx="11" cy="18" r="4" fill="#e2462e"/><circle cx="20" cy="15" r="4.4" fill="#e2462e"/><circle cx="17" cy="23" r="3.6" fill="#c93222"/><circle cx="9.6" cy="16.6" r="1.4" fill="#ff8a6a"/><circle cx="18.4" cy="13.4" r="1.5" fill="#ff8a6a"/></svg>`,
  mat_gel: `<svg viewBox="0 0 32 32"><path d="M6 19 Q6 9 16 9 Q26 9 26 19 Q26 26 16 26 Q6 26 6 19 Z" fill="#5fc84a"/><path d="M9 17 Q9 12 16 12 Q23 12 23 17 Q23 21 16 21 Q9 21 9 17 Z" fill="#9ef07a"/><circle cx="12.5" cy="14.5" r="2" fill="#e0ffcc"/><circle cx="20" cy="20" r="1.4" fill="#4ba838"/></svg>`,
  mat_cap: `<svg viewBox="0 0 32 32"><rect x="12" y="18" width="8" height="10" rx="2" fill="#f6e3b8"/><path d="M3 17 Q16 3 29 17 Q16 21 3 17 Z" fill="#e07a2a"/><path d="M6 15 Q16 8 26 15 Q16 18 6 15 Z" fill="#f29a44"/><circle cx="11" cy="13" r="2" fill="#fff4dd"/><circle cx="20" cy="12.5" r="1.6" fill="#fff4dd"/><circle cx="16" cy="16" r="1.6" fill="#fff4dd"/></svg>`,
  mat_ribbon: `<svg viewBox="0 0 32 32"><path d="M15 14 L4 7 L4 21 Z" fill="#e83a5a"/><path d="M17 14 L28 7 L28 21 Z" fill="#e83a5a"/><circle cx="16" cy="14" r="4" fill="#ff6f8a"/><path d="M14 17 L11 27 L15 24 L16 18 Z" fill="#c22a44"/><path d="M18 17 L21 27 L17 24 L16 18 Z" fill="#c22a44"/></svg>`,
  mat_carp: `<svg viewBox="0 0 32 32"><ellipse cx="17" cy="16" rx="11" ry="6.5" fill="#c9b884"/><ellipse cx="17" cy="14.6" rx="9" ry="3.4" fill="#ded0a4"/><path d="M7 16 L1 11 L1 21 Z" fill="#8f7f4c"/><circle cx="23" cy="14.4" r="1.6" fill="#1c2233"/><path d="M12 12 q4 -3 8 0" stroke="#a89a68" stroke-width="1.4" fill="none"/></svg>`,
  mat_trout: `<svg viewBox="0 0 32 32"><ellipse cx="17" cy="16" rx="11" ry="6.5" fill="#a8e0f8"/><path d="M7 16 L1 11 L1 21 Z" fill="#5aa8cc"/><rect x="9" y="12" width="13" height="2.4" rx="1.2" fill="#ff9ad5"/><rect x="11" y="18" width="11" height="2" rx="1" fill="#ffe06a"/><circle cx="23" cy="14.4" r="1.6" fill="#1c2233"/></svg>`,
  mat_goldfish: `<svg viewBox="0 0 32 32"><ellipse cx="17" cy="16" rx="11" ry="6.5" fill="#ffd24a"/><ellipse cx="17" cy="14.6" rx="9" ry="3.2" fill="#fff3b0"/><path d="M7 16 L1 11 L1 21 Z" fill="#c99a12"/><circle cx="23" cy="14.4" r="1.7" fill="#1c2233"/><path d="M25 6 L26.4 9 L29.4 10.4 L26.4 11.8 L25 14.8 L23.6 11.8 L20.6 10.4 L23.6 9 Z" fill="#fffbe0"/></svg>`,
  mat_pearl: `<svg viewBox="0 0 32 32"><circle cx="16" cy="17" r="10" fill="#a8d8ea"/><circle cx="16" cy="16" r="8.4" fill="#eefcff"/><circle cx="13" cy="13" r="3" fill="#ffffff"/><circle cx="20" cy="20" r="1.6" fill="#d8f4ff"/><path d="M26 6 L27 8.4 L29.4 9.4 L27 10.4 L26 12.8 L25 10.4 L22.6 9.4 L25 8.4 Z" fill="#ffffff"/></svg>`,
  sword_star: `<svg viewBox="0 0 32 32"><g transform="rotate(38 16 16)"><rect x="13" y="1" width="6" height="19" rx="1" fill="#c8d4ff" opacity=".45"/><rect x="14" y="2" width="4" height="18" fill="#f2f8ff"/><rect x="15.6" y="2" width="1.4" height="18" fill="#a8b8e8"/><rect x="10.5" y="19.5" width="11" height="3" rx="1" fill="#6f7ac8"/><rect x="14.2" y="22.2" width="3.6" height="7" rx="1.2" fill="#2b2f5a"/><path d="M16 0.6 L17 3 L19.4 4 L17 5 L16 7.4 L15 5 L12.6 4 L15 3 Z" fill="#ffffff"/></g></svg>`,
  hat_star: `<svg viewBox="0 0 32 32"><path d="M5 23 L5 8 L10.5 14 L16 5 L21.5 14 L27 8 L27 23 Z" fill="#6f7ac8"/><rect x="5" y="21.5" width="22" height="5" rx="1.6" fill="#4a5290"/><circle cx="16" cy="12" r="1.9" fill="#ffffff"/><circle cx="10" cy="18" r="1.4" fill="#cfe4ff"/><circle cx="22" cy="18" r="1.4" fill="#cfe4ff"/><path d="M16 15 L17 17.4 L19.4 18.4 L17 19.4 L16 21.8 L15 19.4 L12.6 18.4 L15 17.4 Z" fill="#ffffff" opacity=".85"/></svg>`,
  mat_star: `<svg viewBox="0 0 32 32"><path d="M16 3 L19 13 L29 16 L19 19 L16 29 L13 19 L3 16 L13 13 Z" fill="#b6c8ff"/><path d="M16 7 L17.6 14 L24 16 L17.6 18 L16 25 L14.4 18 L8 16 L14.4 14 Z" fill="#e8f0ff"/><circle cx="16" cy="16" r="2" fill="#ffffff"/></svg>`,
  sword_tide: `<svg viewBox="0 0 32 32"><g transform="rotate(38 16 16)"><rect x="13" y="1" width="6" height="19" rx="1" fill="#78cfd1" opacity=".45"/><rect x="14" y="2" width="4" height="18" fill="#e8ffff"/><rect x="15.5" y="2" width="1.5" height="18" fill="#7bbfca"/><rect x="10" y="19.5" width="12" height="3" fill="#c6aa69"/><rect x="14" y="22.5" width="4" height="7" fill="#425c68"/><path d="M16 3 Q19 7 16 10 Q13 7 16 3" fill="#75d7d7"/></g></svg>`,
  hat_captain: `<svg viewBox="0 0 32 32"><path d="M4 20 Q16 16 28 20 L25 24 H7 Z" fill="#222f42"/><path d="M8 20 L10 10 Q16 5 22 10 L24 20 Z" fill="#3c5368"/><rect x="8" y="18" width="16" height="3" fill="#b8a46b"/><circle cx="16" cy="15" r="2.4" fill="#bfe7e7"/></svg>`,
  ring_maple: `<svg viewBox="0 0 32 32"><circle cx="16" cy="19" r="8" fill="none" stroke="#d9a93a" stroke-width="3.2"/><circle cx="16" cy="19" r="8" fill="none" stroke="#ffe6a0" stroke-width="1" opacity=".8"/><path d="M16 2 L18.6 6 L23 5 L21.5 9.6 L25 12 L20.6 13 L19 17 L16 14 L13 17 L11.4 13 L7 12 L10.5 9.6 L9 5 L13.4 6 Z" fill="#c8402c" stroke="#8e2a1c" stroke-width="0.8"/></svg>`,
  ring_pearl: `<svg viewBox="0 0 32 32"><circle cx="16" cy="19" r="8" fill="none" stroke="#7fa8c8" stroke-width="3.2"/><circle cx="16" cy="19" r="8" fill="none" stroke="#e8fbff" stroke-width="1" opacity=".7"/><circle cx="16" cy="9.5" r="5.4" fill="#a8d8ea"/><circle cx="16" cy="9" r="4.4" fill="#f2feff"/><circle cx="14.2" cy="7.4" r="1.5" fill="#ffffff"/></svg>`,
  ring_star: `<svg viewBox="0 0 32 32"><circle cx="16" cy="19" r="8" fill="none" stroke="#6f7ac8" stroke-width="3.2"/><circle cx="16" cy="19" r="8" fill="none" stroke="#cfd8ff" stroke-width="1" opacity=".8"/><path d="M16 3 L17.6 8 L22.6 9.6 L17.6 11.2 L16 16.2 L14.4 11.2 L9.4 9.6 L14.4 8 Z" fill="#f2f8ff"/><path d="M16 17 L17 19.4 L19.4 20.4 L17 21.4 L16 23.8 L15 21.4 L12.6 20.4 L15 19.4 Z" fill="#ffffff" opacity=".8"/></svg>`,
  cape_traveler: `<svg viewBox="0 0 32 32"><path d="M11 5 Q16 3 21 5 L25 27 Q16 30 7 27 Z" fill="#6f8f5a"/><path d="M13 6 L16 27 L19 6 Z" fill="#8fb87a" opacity=".7"/><path d="M7 27 Q16 30 25 27" stroke="#3f5a34" stroke-width="1.8" fill="none"/><rect x="13.4" y="3" width="5.2" height="3" rx="1.4" fill="#c9a24a"/></svg>`,
  cape_guardian: `<svg viewBox="0 0 32 32"><path d="M11 5 Q16 3 21 5 L25 27 Q16 30 7 27 Z" fill="#3f7a5a"/><path d="M16 8 Q20 12 16 22 Q12 12 16 8 Z" fill="#8fe0a8" opacity=".8"/><path d="M7 27 Q16 30 25 27" stroke="#204a34" stroke-width="1.8" fill="none"/><rect x="13.4" y="3" width="5.2" height="3" rx="1.4" fill="#e2c46a"/></svg>`,
  cape_tide: `<svg viewBox="0 0 32 32"><path d="M11 5 Q16 3 21 5 L25 27 Q16 30 7 27 Z" fill="#2f6a78"/><path d="M9 13 Q16 10 23 13 M9 19 Q16 16 23 19 M9 25 Q16 22 23 25" stroke="#8fe3dc" stroke-width="1.8" fill="none" opacity=".9"/><path d="M7 27 Q16 30 25 27" stroke="#1c4450" stroke-width="1.8" fill="none"/><rect x="13.4" y="3" width="5.2" height="3" rx="1.4" fill="#b8d7ff"/></svg>`,
  potion_hp: `<svg viewBox="0 0 32 32"><rect x="13" y="3" width="6" height="4" fill="#cfd8e2"/><rect x="11.5" y="2" width="9" height="3" rx="1" fill="#8a94a3"/><rect x="9" y="7" width="14" height="20" rx="5" fill="#b32438"/><rect x="10.5" y="9" width="11" height="16" rx="4" fill="#ff5c6e"/><rect x="12" y="11" width="3.4" height="6" rx="1.6" fill="#ffffff" opacity=".75"/></svg>`,
  mat_shell: `<svg viewBox="0 0 32 32"><path d="M5 24 Q7 9 16 7 Q25 9 27 24 Z" fill="#89aaa7"/><path d="M8 23 Q10 13 16 11 Q22 13 24 23" fill="#c6ded4"/><path d="M12 22 L13 13 M16 22 L16 10 M20 22 L19 13" stroke="#6d9492" stroke-width="1.5"/><circle cx="12" cy="18" r="1.2" fill="#f1fff0"/></svg>`,
  mat_ghost_coin: `<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="#627f9b"/><circle cx="16" cy="16" r="9" fill="#a8c2d2"/><circle cx="16" cy="16" r="6" fill="#738da2"/><path d="M13 12 Q16 9 19 12 L18 17 L14 17 Z M13 20 L16 18 L19 20" fill="none" stroke="#e8f8f6" stroke-width="1.5"/></svg>`,
  mat_sea_glass: `<svg viewBox="0 0 32 32"><path d="M6 23 L9 9 L20 4 L26 17 L18 27 Z" fill="#56aeb0"/><path d="M9 20 L12 10 L19 7 L23 17 L17 24 Z" fill="#a6e6df"/><path d="M12 11 L19 7 L16 16 Z" fill="#effff0" opacity=".8"/><path d="M17 17 L23 17 L18 24 Z" fill="#5ac4c4"/></svg>`,
  mat_score: `<svg viewBox="0 0 32 32"><path d="M7 5 L24 7 L26 26 L8 24 Z" fill="#e9d9ad"/><path d="M11 11 Q14 8 17 12 Q20 15 23 11" fill="none" stroke="#75859a" stroke-width="1.4"/><path d="M11 17 L21 18 M11 21 L19 22" stroke="#9a7c54" stroke-width="1.2"/><circle cx="16" cy="13" r="2" fill="#a8c8d0"/></svg>`,
  /* 3차 — 시간의 수호자 세트 · 시계탑 재료 */
  sword_chrono: `<svg viewBox="0 0 32 32"><g transform="rotate(38 16 16)"><rect x="13" y="1" width="6" height="19" rx="1" fill="#ffe6a0" opacity=".5"/><rect x="14" y="2" width="4" height="18" fill="#fff8e0"/><rect x="15.5" y="2" width="1.5" height="18" fill="#d8b866"/><rect x="10" y="19.5" width="12" height="3.2" rx="1" fill="#c9a24a"/><circle cx="16" cy="21" r="2.4" fill="#fff2c0"/><path d="M16 18.6 L16 21 L17.6 22.2" stroke="#8a6a2a" stroke-width="1" fill="none"/><rect x="14" y="22.7" width="4" height="7" rx="1.2" fill="#4a3a2a"/><path d="M16 1 L17 3.6 L19.6 4.6 L17 5.6 L16 8.2 L15 5.6 L12.4 4.6 L15 3.6 Z" fill="#ffffff"/></g></svg>`,
  hat_chrono: `<svg viewBox="0 0 32 32"><path d="M5 24 L5 10 L10.5 15 L16 6 L21.5 15 L27 10 L27 24 Z" fill="#e8d5a0"/><rect x="5" y="22.4" width="22" height="4.6" rx="1.6" fill="#c9a24a"/><circle cx="16" cy="15" r="5.6" fill="#fff6dc" stroke="#b88f3a" stroke-width="1.4"/><path d="M16 10.6 L16 15 L19 17" stroke="#8a6a2a" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M8 12 L9 14 L11 14.6 L9 15.4 L8 17.4 L7 15.4 L5 14.6 L7 14 Z" fill="#ffe6a0"/></svg>`,
  ring_chrono: `<svg viewBox="0 0 32 32"><circle cx="16" cy="19" r="8" fill="none" stroke="#c9a24a" stroke-width="3.2"/><circle cx="16" cy="19" r="8" fill="none" stroke="#fff2c0" stroke-width="1" opacity=".85"/><circle cx="16" cy="9" r="6" fill="#fff8e0" stroke="#b88f3a" stroke-width="1.4"/><path d="M16 4.6 L16 9 L19 11" stroke="#8a6a2a" stroke-width="1.5" fill="none" stroke-linecap="round"/><circle cx="16" cy="9" r="1.2" fill="#8a6a2a"/></svg>`,
  cape_chrono: `<svg viewBox="0 0 32 32"><path d="M11 5 Q16 3 21 5 L25 27 Q16 30 7 27 Z" fill="#f2ecdc"/><path d="M11 5 L16 26 L21 5 Z" fill="#fffaf0" opacity=".85"/><path d="M9 12 Q16 9 23 12" stroke="#d8b866" stroke-width="1.6" fill="none"/><path d="M7 27 Q16 30 25 27" stroke="#b88f3a" stroke-width="1.8" fill="none"/><circle cx="16" cy="19" r="3.4" fill="#ffe6a0" stroke="#b88f3a" stroke-width="1"/><path d="M16 16.8 L16 19 L17.6 20" stroke="#8a6a2a" stroke-width="1.1" fill="none"/><rect x="13.4" y="3" width="5.2" height="3" rx="1.4" fill="#ffe6a0"/></svg>`,
  mat_veil: `<svg viewBox="0 0 32 32"><path d="M5 19 Q8 9 16 9 Q24 9 27 19 Q21 22 16 22 Q11 22 5 19 Z" fill="#d8f2ff"/><path d="M8 18 Q11 12 16 12 Q21 12 24 18 Q20 20 16 20 Q12 20 8 18 Z" fill="#ffffff" opacity=".9"/><path d="M5 22 Q11 25 16 24 Q21 25 27 22" stroke="#a8d4e8" stroke-width="1.4" fill="none"/><circle cx="11" cy="16" r="1.2" fill="#bfe4f4"/><circle cx="21" cy="15" r="1" fill="#bfe4f4"/></svg>`,
  mat_cog: `<svg viewBox="0 0 32 32"><g transform="translate(16 16)"><g fill="#c9a24a"><rect x="-2.6" y="-15" width="5.2" height="6" rx="1"/><rect x="-2.6" y="9" width="5.2" height="6" rx="1"/><rect x="-15" y="-2.6" width="6" height="5.2" rx="1"/><rect x="9" y="-2.6" width="6" height="5.2" rx="1"/><rect x="-12.6" y="-12.6" width="6" height="6" rx="1" transform="rotate(45 -9.6 -9.6)"/><rect x="6.6" y="-12.6" width="6" height="6" rx="1" transform="rotate(-45 9.6 -9.6)"/><rect x="-12.6" y="6.6" width="6" height="6" rx="1" transform="rotate(-45 -9.6 9.6)"/><rect x="6.6" y="6.6" width="6" height="6" rx="1" transform="rotate(45 9.6 9.6)"/></g><circle cx="0" cy="0" r="11" fill="#e8c46a"/><circle cx="0" cy="0" r="7.4" fill="#fff2c0"/><circle cx="0" cy="0" r="3.2" fill="#8a6a2a"/></g></svg>`,
  mat_time: `<svg viewBox="0 0 32 32"><path d="M16 2 L22 9 L26 18 L18 28 L10 28 L5 18 L9 9 Z" fill="#ffe6a0"/><path d="M16 6 L20 11 L23 18 L17 24 L12 24 L9 18 L12 11 Z" fill="#fff8e0"/><circle cx="16" cy="16" r="5" fill="none" stroke="#c9a24a" stroke-width="1.4"/><path d="M16 12 L16 16 L19 17.6" stroke="#8a6a2a" stroke-width="1.4" fill="none" stroke-linecap="round"/><path d="M27 5 L28 7 L30 7.8 L28 8.6 L27 10.8 L26 8.6 L24 7.8 L26 7 Z" fill="#ffffff"/></svg>`,
  /* 3번 — 텃밭 작물 · 희귀 어종 · 새 요리 */
  crop_strawberry: `<svg viewBox="0 0 32 32"><path d="M16 11 C10 11 6 15 6 20 C6 26 11 29 16 29 C21 29 26 26 26 20 C26 15 22 11 16 11 Z" fill="#e2462e"/><path d="M16 13 C11 13 8 16 8 20 C8 25 12 27 16 27" fill="#ff6a7a" opacity=".7"/><path d="M11 8 L16 12 L21 8 L19 14 H13 Z" fill="#3f9a52"/><circle cx="12" cy="18" r="1.3" fill="#ffe0a8"/><circle cx="19" cy="17" r="1.3" fill="#ffe0a8"/><circle cx="16" cy="22" r="1.3" fill="#ffe0a8"/><circle cx="21" cy="23" r="1" fill="#ffe0a8"/><circle cx="11" cy="24" r="1" fill="#ffe0a8"/></svg>`,
  crop_goldmush: `<svg viewBox="0 0 32 32"><rect x="12" y="17" width="8" height="12" rx="2.4" fill="#f6e3b8"/><path d="M3 16 Q16 2 29 16 Q16 20 3 16 Z" fill="#e2a018"/><path d="M6 14 Q16 7 26 14 Q16 17 6 14 Z" fill="#ffc23a"/><circle cx="11" cy="12" r="2" fill="#fff3b0"/><circle cx="20" cy="11" r="1.6" fill="#fff3b0"/><circle cx="16" cy="15" r="1.6" fill="#fff3b0"/><path d="M24 4 L25 6 L27 6.8 L25 7.6 L24 9.6 L23 7.6 L21 6.8 L23 6 Z" fill="#fff8dc"/></svg>`,
  crop_starherb: `<svg viewBox="0 0 32 32"><rect x="15" y="13" width="2" height="16" fill="#5a7a9a"/><path d="M16 18 C10 16 6 12 6 8 C12 9 16 12 16 18 Z" fill="#8fa8e8"/><path d="M16 15 C22 13 26 9 26 5 C20 6 16 9 16 15 Z" fill="#b6c8ff"/><path d="M16 25 C11 23 8 20 8 17 C13 18 16 20 16 25 Z" fill="#7f9ae0"/><path d="M16 2 L17.2 5 L20 6 L17.2 7 L16 10 L14.8 7 L12 6 L14.8 5 Z" fill="#ffffff"/></svg>`,
  crop_turnip: `<svg viewBox="0 0 32 32"><path d="M16 10 C10 10 7 15 8 21 C9 27 13 30 16 30 C19 30 23 27 24 21 C25 15 22 10 16 10 Z" fill="#f4f0ff"/><path d="M16 11 C11 12 9 16 10 21 C11 25 13 27 16 27" fill="#fffaf0" opacity=".8"/><path d="M12 12 L10 4 L16 9 Z" fill="#5cc063"/><path d="M16 10 L16 3 L20 9 Z" fill="#6fd070"/><path d="M18 11 L24 6 L22 12 Z" fill="#5cc063"/><path d="M9 18 q7 3 14 0" stroke="#c58cff" stroke-width="2" fill="none"/><path d="M10 23 q6 2 12 0" stroke="#8fd8ff" stroke-width="2" fill="none"/></svg>`,
  seed_strawberry: `<svg viewBox="0 0 32 32"><path d="M6 18 Q16 6 26 18 Q16 24 6 18 Z" fill="#a86a3a"/><path d="M8 18 Q16 10 24 18 Q16 22 8 18 Z" fill="#cf9a5a"/><circle cx="12" cy="17" r="1.6" fill="#ff6a7a"/><circle cx="17" cy="15.5" r="1.6" fill="#ff6a7a"/><circle cx="21" cy="18" r="1.4" fill="#ff6a7a"/><path d="M16 11 L16 5 M13 8 Q16 6 19 8" stroke="#4f8a3a" stroke-width="1.6" fill="none"/></svg>`,
  seed_goldmush: `<svg viewBox="0 0 32 32"><path d="M7 19 Q16 8 25 19 Q16 23 7 19 Z" fill="#c98a12"/><path d="M9 18 Q16 11 23 18 Q16 21 9 18 Z" fill="#ffc23a"/><rect x="13" y="19" width="6" height="7" rx="1.6" fill="#f6e3b8"/><circle cx="13" cy="16" r="1.2" fill="#fff3b0"/><circle cx="19" cy="16" r="1.2" fill="#fff3b0"/></svg>`,
  seed_starherb: `<svg viewBox="0 0 32 32"><path d="M16 28 L11 17 L16 20 L21 17 Z" fill="#8fa8e8"/><path d="M16 20 L16 5" stroke="#b6c8ff" stroke-width="2"/><path d="M16 4 L17.2 7 L20 8 L17.2 9 L16 12 L14.8 9 L12 8 L14.8 7 Z" fill="#ffffff"/><path d="M16 26 L9 30 L15 22 Z" fill="#5a7a9a"/><path d="M16 26 L23 30 L17 22 Z" fill="#5a7a9a"/></svg>`,
  seed_turnip: `<svg viewBox="0 0 32 32"><path d="M16 12 C11 12 9 16 10 21 C11 26 14 28 16 28 C18 28 21 26 22 21 C23 16 21 12 16 12 Z" fill="#f4f0ff"/><path d="M16 12 L16 4 L20 10 Z" fill="#5cc063"/><path d="M14 12 L9 7 L12 13 Z" fill="#6fd070"/><path d="M10 19 q6 2 12 0" stroke="#c58cff" stroke-width="1.8" fill="none"/></svg>`,
  mat_emberkoi: `<svg viewBox="0 0 32 32"><ellipse cx="17" cy="16" rx="11" ry="6.5" fill="#ff8a4a"/><ellipse cx="17" cy="14.6" rx="9" ry="3.2" fill="#ffd0a0"/><path d="M7 16 L1 11 L1 21 Z" fill="#c94a1a"/><circle cx="23" cy="14.4" r="1.7" fill="#1c2233"/><path d="M9 12 q4 -3 8 0" stroke="#ffe0a8" stroke-width="1.4" fill="none"/><path d="M24 5 L25.4 8 L28.4 9.4 L25.4 10.8 L24 13.8 L22.6 10.8 L19.6 9.4 L22.6 8 Z" fill="#ffe6a0"/></svg>`,
  mat_mistray: `<svg viewBox="0 0 32 32"><path d="M4 20 Q16 6 28 20 Q16 26 4 20 Z" fill="#a8d8e8"/><path d="M7 19 Q16 10 25 19 Q16 23 7 19 Z" fill="#e0f4fa"/><path d="M28 20 L32 17 L32 23 Z" fill="#6aa8bc"/><circle cx="12" cy="16" r="1.3" fill="#3a5a6a"/><circle cx="19" cy="15" r="1.1" fill="#3a5a6a"/><path d="M2 12 q6 -4 12 0 M18 8 q6 -4 12 0" stroke="#d8f2ff" stroke-width="1.4" fill="none" opacity=".8"/></svg>`,
  mat_mooneel: `<svg viewBox="0 0 32 32"><path d="M3 19 Q9 12 16 16 Q23 20 29 14 Q26 24 18 24 Q10 24 3 19 Z" fill="#7f9ae0"/><path d="M6 19 Q11 14 16 17 Q21 20 26 16" stroke="#d8e4ff" stroke-width="2" fill="none"/><circle cx="24" cy="14" r="1.5" fill="#1c2233"/><path d="M25 4 A7 7 0 1 0 29 14 A5.6 5.6 0 1 1 25 4 Z" fill="#ffe6a0"/></svg>`,
  dish_pie: `<svg viewBox="0 0 32 32"><ellipse cx="16" cy="23" rx="13" ry="4.4" fill="#dfe7ee"/><path d="M5 22 L7 13 L25 13 L27 22 Z" fill="#d99a4a"/><path d="M7 13 Q16 9 25 13 Q16 16 7 13 Z" fill="#f0bc72"/><path d="M9 14 L12 14 M14 13.4 L17 13.4 M19 13.6 L22 13.6" stroke="#c9772a" stroke-width="1.4"/><circle cx="12" cy="12" r="2" fill="#e2462e"/><circle cx="17" cy="11.4" r="2.2" fill="#e2462e"/><circle cx="22" cy="12.4" r="1.8" fill="#e2462e"/><path d="M11 8 q2 -2 0 -4" stroke="#fff0d0" stroke-width="1.2" fill="none" opacity=".7"/></svg>`,
  dish_cream: `<svg viewBox="0 0 32 32"><path d="M5 16 H27 L24 26 Q23 28 21 28 H11 Q9 28 8 26 Z" fill="#e8dcc0"/><rect x="4" y="13.5" width="24" height="3.4" rx="1.7" fill="#f4ecd8"/><ellipse cx="16" cy="14.6" rx="10" ry="2.6" fill="#ffe0a8"/><circle cx="12" cy="13" r="2" fill="#ffd08a"/><circle cx="19" cy="12" r="1.6" fill="#ffc23a"/><path d="M11 6 q2 -3 0 -4" stroke="#fff0d0" stroke-width="1.4" fill="none" opacity=".7"/><path d="M20 6 q2 -3 0 -4" stroke="#fff0d0" stroke-width="1.4" fill="none" opacity=".6"/></svg>`,
  dish_tea: `<svg viewBox="0 0 32 32"><path d="M8 14 H24 L22 24 Q21 27 18 27 H14 Q11 27 10 24 Z" fill="#8fa8e8"/><path d="M8 14 H24 L23 18 H9 Z" fill="#b6c8ff"/><path d="M24 16 Q30 17 28 22 Q27 24 24 23" fill="none" stroke="#8fa8e8" stroke-width="2"/><ellipse cx="16" cy="13.4" rx="9" ry="2.4" fill="#dfe8ff"/><path d="M18 4 L19.2 7 L22 8 L19.2 9 L18 12 L16.8 9 L14 8 L16.8 7 Z" fill="#fff8dc"/><path d="M11 7 q2 -3 0 -4" stroke="#e8f0ff" stroke-width="1.2" fill="none" opacity=".7"/></svg>`,
  dish_eel: `<svg viewBox="0 0 32 32"><ellipse cx="16" cy="24" rx="13" ry="4" fill="#dfe7ee"/><path d="M6 21 Q12 12 16 18 Q20 24 26 16 Q25 24 18 25 Q10 26 6 21 Z" fill="#8a6a4a"/><path d="M8 20 Q13 13 16 18 Q20 22 25 16" stroke="#c99a6a" stroke-width="1.8" fill="none"/><path d="M7 23 q9 3 18 -1" stroke="#ffe6a0" stroke-width="1.4" fill="none"/><circle cx="8" cy="18" r="1.4" fill="#2a1a12"/><path d="M12 14 q3 -3 6 0" stroke="#5c8a3a" stroke-width="1.3" fill="none"/></svg>`,
  dish_salad: `<svg viewBox="0 0 32 32"><path d="M4 16 H28 L25 26 Q24 28 21 28 H11 Q8 28 7 26 Z" fill="#e8f0e4"/><path d="M6 16 H26" stroke="#c8d8c4" stroke-width="2"/><circle cx="11" cy="14" r="4" fill="#6fd070"/><circle cx="17" cy="12.5" r="4.4" fill="#8fe08a"/><circle cx="23" cy="14" r="3.6" fill="#5cc063"/><path d="M9 13 L13 15 M18 11 L21 14" stroke="#c58cff" stroke-width="1.8"/><circle cx="14" cy="10" r="1.5" fill="#e2462e"/><circle cx="21" cy="9.6" r="1.3" fill="#e2462e"/></svg>`
};

/* 생성 초상화 경로 — art.js의 에셋 표를 따른다 (없으면 기본 경로) */
function npcPortraitUrl(key) {
  if (typeof Art !== 'undefined' && Art.assetUrl && Art.assetUrl(key)) return Art.assetUrl(key);
  return 'assets/' + key + '.webp';
}

function jobOnlyTag(jobId) {
  const job = jobId && JOBS[jobId];
  return job ? `<span class="job-only-tag">${job.name} 전용</span>` : '';
}

const UI = {
  game: null,
  rects: [],
  toasts: [],
  panel: null,       // 'stats' | 'shop' | 'healer' | 'craft' | 'quests' | 'death' | 'campfire'
  mouse: null,
  activeNpc: null,
  shopTab: 'buy',
  statsEl: null,
  npcEl: null,
  craftEl: null,
  deathEl: null,
  fireEl: null,
  homeEl: null,
  jobEl: null,
  dexEl: null,
  questsEl: null,
  saveEl: null,
  multiEl: null,
  pendingImport: null,
  homeTab: 'furn',
  homePlot: -1,
  hintAlpha: 1,

  init(game) {
    this.game = game;
    this.statsEl = document.getElementById('statwin');
    this.npcEl = document.getElementById('npcwin');
    this.craftEl = document.getElementById('craftwin');
    this.deathEl = document.getElementById('deathwin');
    this.fireEl = document.getElementById('firewin');
    this.homeEl = document.getElementById('homewin');
    this.jobEl = document.getElementById('jobwin');
    this.dexEl = document.getElementById('dexwin');
    this.questsEl = document.getElementById('questwin');
    this.saveEl = document.getElementById('savewin');
    this.multiEl = document.getElementById('multiwin');
    this.bondEl = document.getElementById('bondwin');
    this.enhFxEl = document.getElementById('enhfx');
    this.buildStats();
    this.buildCraft();
    this.buildCampfire();
    this.buildHome();
    this.buildJob();
    this.buildDex();
    this.buildQuests();
    this.buildSave();
    this.buildMulti();
    this.buildBonds();
    this.initItemTips();
    document.getElementById('stage').addEventListener('mousedown', (e) => this.game.onClick(e));
    document.getElementById('stage').addEventListener('mousemove', (e) => {
      const r = this.game.canvas.getBoundingClientRect();
      this.mouse = {
        x: (e.clientX - r.left) / r.width * GAME_W,
        y: (e.clientY - r.top) / r.height * GAME_H
      };
    });
    document.getElementById('stage').addEventListener('mouseleave', () => { this.mouse = null; });
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') this.closePanel();
    });
    /* 창을 열기 전에도 DOM 값이 실제 플레이어와 맞도록 한 번 채운다 */
    if (this.game && this.game.player) this.refresh();
  },

  /* ---------------- 스탯 / 인벤토리 창 ---------------- */
  buildStats() {
    this.statsEl.innerHTML = `
      <div class="win-title">
        <span>스탯 &amp; 인벤토리</span>
        <button class="win-close" data-close="1">✕</button>
      </div>
      <div class="win-body stats-body">
        <div class="stat-left">
          <div class="char-line"><span class="tag">LV</span><b id="st-lv">1</b><span class="job" id="st-job">초보자 · 유준</span></div>
          <div class="row"><span>HP</span><b id="st-hp">60 / 60</b></div>
          <div class="row"><span>MP</span><b id="st-mp">30 / 30</b></div>
          <div class="row"><span>EXP</span><b id="st-exp">0 / 45</b></div>
          <div class="row"><span>공격력</span><b id="st-atk">18</b></div>
          <div class="row"><span>치명타</span><b id="st-crit">12%</b></div>
          <div class="divider"></div>
          <div class="growth-title">내실 기여도 <i>장비 · 도감 · 모닥불로 성장</i></div>
          <div class="growth-head"><span>내실</span><span>공격력</span><span>최대HP</span></div>
          <div class="growth-rows" id="st-growth"></div>
          <div class="growth-total"><span>합계</span><b id="st-growth-atk">0</b><b id="st-growth-hp">0</b></div>
          <div class="divider"></div>
          <div class="row"><span>특수 옵션</span><b id="st-opt">없음</b></div>
          <div class="row"><span>세트 효과</span><b id="st-set">없음</b></div>
          <div class="row"><span>칭호</span><b id="st-title">-</b></div>
          <p class="tip">AP 대신 <b>장비 강화(+1~+7) · 장신구 · 도감 · 보스 트로피 · 모닥불 · 요리</b>로 강해집니다.<br>레벨업은 기본 성장만 조금 줍니다.</p>
          <button class="job-open-btn" id="st-jobopen">전직 / 직업 변경 (J)</button>
          <button class="job-open-btn save-open-btn" id="st-saveopen">세이브 내보내기 / 불러오기</button>
        </div>
        <div class="stat-right">
          <div class="inv-title">장착 장비</div>
          <div class="equip-slots">
            <div class="eq-slot" id="eq-weapon" data-eqslot="weapon"></div>
            <div class="eq-slot" id="eq-hat" data-eqslot="hat"></div>
            <div class="eq-slot" id="eq-ring" data-eqslot="ring"></div>
            <div class="eq-slot" id="eq-cape" data-eqslot="cape"></div>
          </div>
          <div class="inv-title inv-title2">인벤토리</div>
          <div class="inv-grid" id="inv-grid"></div>
          <div class="meso-row"><span class="coin"></span><b id="inv-meso">200</b> 메소</div>
          <div class="mat-strip" id="mat-strip"></div>
          <div class="inv-title enh-title">장비 강화 <i>+1 ~ +7 · 실패해도 안전</i></div>
          <div class="enh-list" id="enh-list"></div>
          <p class="tip">포션은 1 / 2 키 · 요리는 3 키 또는 클릭으로 섭취합니다. 장비를 클릭하면 장착/해제됩니다.</p>
        </div>
      </div>`;
    this.statsEl.querySelector('[data-close]').addEventListener('click', () => this.closePanel());
    this.statsEl.querySelectorAll('[data-eqslot]').forEach(el => {
      el.addEventListener('click', () => this.unequip(el.dataset.eqslot));
    });
    const jobBtn = this.statsEl.querySelector('#st-jobopen');
    if (jobBtn) jobBtn.addEventListener('click', () => this.openJobSelect());
    const saveBtn = this.statsEl.querySelector('#st-saveopen');
    if (saveBtn && saveBtn.addEventListener) saveBtn.addEventListener('click', () => this.openSave());
    this.renderInv();
    this.renderEquip();
    this.renderEnh();
  },

  /** 스탯 창의 내실 기여도 표 — 합계가 총 공격력·최대HP 와 맞는다 */
  renderGrowth() {
    const box = document.getElementById('st-growth');
    if (!box) return;
    const p = this.game && this.game.player;
    if (!p || typeof p.statBreakdown !== 'function') return;
    const bd = p.statBreakdown();
    const num = (n) => (n > 0 ? `+${n}` : n < 0 ? `${n}` : '—');
    const cls = (n) => (n > 0 ? 'up' : n < 0 ? 'down' : 'zero');
    box.innerHTML = bd.rows.map(r => `
      <div class="growth-row" data-tip="growth:${r.key}"><span class="g-label">${r.label}<em>${r.hint}</em></span>` +
      `<b class="g-atk ${cls(r.atk)}">${num(r.atk)}</b><b class="g-hp ${cls(r.hp)}">${num(r.hp)}</b></div>`).join('');
    const a = document.getElementById('st-growth-atk');
    const h = document.getElementById('st-growth-hp');
    if (a) a.textContent = bd.atk;
    if (h) h.textContent = bd.hp;
  },

  itemStatText(it) {
    const parts = [];
    if (it.atk) parts.push(`공격력 +${it.atk}`);
    if (it.hp) parts.push(`최대HP +${it.hp}`);
    const opt = optText(it.opt);
    if (opt) parts.push(opt);
    return parts.join(' · ');
  },

  /** 베이스 + 강화 수치 + 특수 옵션을 함께 표시 */
  equipStatText(p, id) {
    const it = ITEMS[id];
    if (!it) return '';
    const eb = ENHANCE.bonus(id, p.enhLevel(id));
    const parts = [];
    if (it.atk || eb.atk) parts.push(`공격력 +${it.atk + eb.atk}`);
    if (it.hp || eb.hp) parts.push(`최대HP +${it.hp + eb.hp}`);
    const opt = optText(it.opt);
    if (opt) parts.push(opt);
    return parts.join(' · ');
  },

  renderEquip() {
    const p = this.game.player;
    for (const slot of EQUIP_SLOTS) {
      const el = document.getElementById('eq-' + slot);
      if (!el) continue;
      const label = EQUIP_SLOT_LABEL[slot] || slot;
      const id = p.equip[slot];
      if (id && ITEMS[id]) {
        const it = ITEMS[id];
        const lv = p.enhLevel(id);
        if (el.setAttribute) el.setAttribute('data-tip', 'item:' + id);
        el.className = 'eq-slot filled rare' + it.rare + (lv >= 5 ? ' glow' : '') + (it.opt ? ' has-opt' : '');
        el.innerHTML = `
          <span class="eq-label">${label}</span>
          <div class="eq-icon-row"><div class="eq-icon">${ICON_SVG[it.icon] || ''}</div>${jobOnlyTag(it.job)}</div>
          <div class="eq-name">${lv ? `<b class="enh-num">+${lv}</b> ` : ''}${it.name}</div>
          <div class="eq-stat">${this.equipStatText(p, id)}</div>
          ${it.set && typeof ITEM_SETS !== 'undefined' && ITEM_SETS[it.set] ? `<div class="eq-opt eq-set">세트 · ${ITEM_SETS[it.set].name}</div>` : ''}
          ${it.opt ? `<div class="eq-opt">특수 옵션</div>` : ''}
          <span class="eq-off">클릭=해제</span>`;
      } else {
        if (el.removeAttribute) el.removeAttribute('data-tip');
        el.className = 'eq-slot';
        el.innerHTML = `
          <span class="eq-label">${label}</span>
          <div class="eq-icon empty">+</div>
          <div class="eq-name dim">비어 있음</div>
          <div class="eq-stat dim">${slot === 'ring' || slot === 'cape' ? '상점·보스·제작' : '인벤토리에서 장착'}</div>`;
      }
    }
  },

  /* ---------------- 장비 강화 목록 ---------------- */
  renderEnh() {
    const box = document.getElementById('enh-list');
    if (!box) return;
    const p = this.game.player;
    const ids = Object.keys(p.inv).filter(id => ITEMS[id] && p.inv[id] > 0)
      .sort((a, b) => (ITEMS[b].rare - ITEMS[a].rare) || a.localeCompare(b));
    if (!ids.length) {
      box.innerHTML = `<div class="enh-boost-note">강화 보조 주문서 ${p.enhBoost}장 · +8%p</div><div class="enh-empty">강화할 장비가 없습니다 — 몬스터를 처치해 장비를 모아 보세요</div>`;
      return;
    }
    let html = `<div class="enh-boost-note">강화 보조 주문서 ${p.enhBoost}장 · +8%p</div>`;
    for (const id of ids) {
      const it = ITEMS[id];
      const lv = p.enhLevel(id);
      const cost = p.enhCostOf(id);
      const eb = ENHANCE.bonus(id, lv);
      const equipped = p.equip[it.slot] === id;
      let matsOk = true, matsHtml = '';
      if (cost) {
        matsHtml = Object.keys(cost.mats).map(k => {
          const have = p.matCount(k), need = cost.mats[k];
          if (have < need) matsOk = false;
          return `<span class="${have >= need ? 'ok' : 'no'}">${MATERIALS[k].short} ${have}/${need}</span>`;
        }).join(' <em>·</em> ');
      }
      const rate = cost ? Math.min(0.98, cost.rate + (p.enhBoost > 0 ? 0.08 : 0)) : 0;
      const canGo = !!cost && p.meso >= cost.meso && matsOk;
      html += `
        <div class="enh-row${lv >= 5 ? ' glow' : ''}" data-tip="item:${id}">
          <div class="enh-ic rare${it.rare}">${ICON_SVG[it.icon] || ''}</div>
          <div class="enh-info">
            <b>${lv ? `<i class="enh-num">+${lv}</i> ` : ''}${it.name}${equipped ? ' <em class="enh-eq">착용 중</em>' : ''}</b>
            <span class="enh-stat">${this.equipStatText(p, id)}${lv ? ` <em>(+${eb.atk || 0} 공격 · +${eb.hp || 0} HP)</em>` : ''}</span>
            ${cost
              ? `<span class="enh-cost">다음 +${lv + 1} · ${fmt(cost.meso)} 메소 · 성공 ${Math.round(rate * 100)}%${p.enhBoost > 0 ? ' (보조 +8%p)' : ''} · ${matsHtml}</span>`
              : '<span class="enh-cost max">최고 강화 (+7) — 은은한 광채가 흐릅니다</span>'}
          </div>
          ${cost
            ? `<button data-enh="${id}"${canGo ? '' : ' disabled'}>강화</button>`
            : '<span class="enh-max">MAX</span>'}
        </div>`;
    }
    box.innerHTML = html;
    box.querySelectorAll('[data-enh]').forEach(b => {
      if (!b.addEventListener) return;
      b.addEventListener('click', () => this.game.enhance(b.dataset.enh));
    });
  },

  renderInv() {
    const p = this.game.player;
    const grid = document.getElementById('inv-grid');
    if (!grid) return;
    let html = `
      <div class="slot" data-use="hp" data-tip="potion:hp" title="HP 포션"><div class="ic hp"></div><span>${p.potions.hp}</span><em>1</em></div>
      <div class="slot" data-use="mp" data-tip="potion:mp" title="MP 포션"><div class="ic mp"></div><span>${p.potions.mp}</span><em>2</em></div>`;
    const bigPotionSlots = p.potions.hp_big > 0 ? 1 : 0;
    if (bigPotionSlots) html += `<div class="slot item hp-big" data-use="hp_big" data-tip="potion:hp_big" title="고급 회복약 · HP 120 회복"><div class="item-ic">${ICON_SVG.potion_hp || ''}</div><span>${p.potions.hp_big}</span><b class="food-mark">고급</b></div>`;
    const ids = Object.keys(p.inv).filter(id => ITEMS[id] && p.inv[id] > 0);
    for (const id of ids) {
      const it = ITEMS[id];
      const eq = p.equip[it.slot] === id;
      html += `
        <div class="slot item rare${it.rare}${eq ? ' equipped' : ''}" data-item="${id}" data-tip="item:${id}" title="${ENHANCE.label(id, p.enhLevel(id))} · ${this.equipStatText(p, id)}${it.set && typeof ITEM_SETS !== 'undefined' && ITEM_SETS[it.set] ? ' · 세트 ' + ITEM_SETS[it.set].name : ''}">
          <div class="item-ic">${ICON_SVG[it.icon] || ''}</div>
          <span>${p.inv[id]}</span>
          ${jobOnlyTag(it.job)}
          ${eq ? '<b class="eq-mark">E</b>' : ''}
          ${p.enhLevel(id) ? `<b class="enh-mark">+${p.enhLevel(id)}</b>` : ''}
        </div>`;
    }
    const fids = Object.keys(p.foods).filter(id => FOODS[id] && p.foods[id] > 0);
    for (const id of fids) {
      const f = FOODS[id];
      html += `
        <div class="slot item food" data-food="${id}" data-tip="food:${id}" title="${f.name} · ${f.desc} (클릭 또는 3키로 섭취)">
          <div class="item-ic">${ICON_SVG[f.icon] || ''}</div>
          <span>${p.foods[id]}</span>
          <b class="food-mark">요리</b>
        </div>`;
    }
    for (let i = ids.length + fids.length + 2 + bigPotionSlots; i < 8; i++) html += '<div class="slot empty"></div>';
    grid.innerHTML = html;
    grid.querySelectorAll('[data-item]').forEach(el => {
      el.addEventListener('click', () => this.toggleItem(el.dataset.item));
    });
    grid.querySelectorAll('[data-use]').forEach(el => {
      el.addEventListener('click', () => this.game.usePotion(el.dataset.use));
    });
    grid.querySelectorAll('[data-food]').forEach(el => {
      el.addEventListener('click', () => this.eatFood(el.dataset.food));
    });

    const strip = document.getElementById('mat-strip');
    if (strip) {
      const own = Object.keys(MATERIALS).filter(id => p.matCount(id) > 0);
      strip.innerHTML = own.length
        ? own.map(id => `<span class="mat-chip" data-tip="mat:${id}"><i>${ICON_SVG[MATERIALS[id].icon] || ''}</i>${MATERIALS[id].short}<b>${p.matCount(id)}</b></span>`).join('')
        : '<span class="mat-chip dim">재료 없음 · 연못에서 낚시(F), 들판에서 채집</span>';
    }
  },

  toggleItem(id) {
    const p = this.game.player;
    const it = ITEMS[id];
    if (!it) return;
    const res = p.toggleEquip(id);
    if (!res) {
      if (it.job && it.job !== p.job) {
        this.toast(`${it.name}은(는) ${JOBS[it.job].name} 전용입니다 (현재 ${p.jobName})`, '#ffb3b3');
      } else this.toast('장착할 수 없습니다', '#ffb3b3');
      Sound.play('deny');
      return;
    }
    if (res === 'equip') {
      Sound.play('equip');
      this.toast(`${it.name} 장착 (${this.itemStatText(it)})`, it.rare >= 2 ? '#ffd84a' : '#ffe9a6');
      this.game.addSparkle(p.x, p.y - 60, '#ffe9a6', 12);
    } else {
      Sound.play('select');
      this.toast(`${it.name} 해제`, '#dcefff');
    }
    this.refresh();
    this.game.saveGame();
  },

  unequip(slot) {
    const p = this.game.player;
    const id = p.equip[slot];
    if (!id) { Sound.play('deny'); return; }
    p.equip[slot] = null;
    p.hp = Math.min(p.hp, p.maxHp);
    Sound.play('select');
    this.toast(`${ITEMS[id].name} 해제`, '#dcefff');
    this.refresh();
    this.game.saveGame();
  },

  refresh() {
    /* 창 내용이 다시 그려지면 예전 카드가 남지 않도록 툴팁을 접는다 */
    this.hideTip();
    const p = this.game.player;
    if (!this.statsEl) return;
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set('st-lv', p.level);
    set('st-hp', `${Math.round(p.hp)} / ${p.maxHp}`);
    set('st-mp', `${Math.round(p.mp)} / ${p.maxMp}`);
    set('st-exp', `${p.exp} / ${p.expNeed}`);
    set('st-atk', Math.round(p.atk));
    set('st-job', `${p.jobName} · 유준`);
    set('st-crit', `${Math.round(p.critChance * 100)}%  ·  피해 ${Math.round(p.critDmgMult * 100)}%`);
    const opts = p.optTotal;
    const optParts = [];
    if (opts.crit) optParts.push(`치명 ${Math.round(opts.crit * 100)}%`);
    if (opts.critDmg) optParts.push(`치명피해 ${Math.round(opts.critDmg * 100)}%`);
    if (opts.move) optParts.push(`이속 ${Math.round(opts.move * 100)}%`);
    if (opts.cdr) optParts.push(`쿨감 ${Math.round(opts.cdr * 100)}%`);
    if (opts.def) optParts.push(`피해감소 ${Math.round(opts.def * 100)}%`);
    if (opts.killHp) optParts.push(`처치HP ${opts.killHp}`);
    if (opts.killMp) optParts.push(`처치MP ${opts.killMp}`);
    set('st-opt', optParts.length ? optParts.join(' · ') : '없음');
    const setParts = p.setActive.map(b => b.text);
    const setEl = document.getElementById('st-set');
    if (setEl) setEl.textContent = setParts.length ? setParts.join('  /  ') : '없음';
    set('st-title', (p.story && p.story.title) ? p.story.title : '-');
    this.renderGrowth();
    set('inv-meso', fmt(p.meso));
    this.renderInv();
    this.renderEquip();
    this.renderEnh();
    if (this.panel === 'craft') this.renderCraft();
    if (this.panel === 'dex') this.renderDex();
    if (this.panel === 'quests') this.renderQuests();
    if (this.panel === 'campfire') this.renderCampfire();
    if (this.panel === 'bonds') this.renderBonds();
    if (this.panel === 'shop' && this.activeNpc) this.renderNpc(this.activeNpc);
    if (this.panel === 'local' && this.activeNpc) this.renderLocal(this.activeNpc);
  },

  openStats() {
    if (this.panel === 'stats') { this.closePanel(); return; }
    this.closePanel();
    this.panel = 'stats';
    this.game.paused = true;
    this.refresh();
    this.statsEl.classList.add('show');
    Sound.play('select');
  },

  /* ---------------- v15 — 인연 (Bond) 창 ---------------- */
  buildBonds() {
    if (!this.bondEl) return;
    this.bondEl.innerHTML = `
      <div class="win-title bond-title">
        <span>인연 · 마음을 나눈 사람들</span>
        <button class="win-close" data-close="1">✕</button>
      </div>
      <div class="win-body bond-body">
        <div class="bond-head">
          <b id="bond-sum">0곳</b>
          <span>인연 단계가 오를수록 능력치와 내실 보너스가 함께 오릅니다.</span>
        </div>
        <div class="bond-scroll" id="bond-list"></div>
        <p class="tip">인연은 <b>그 사람의 문제를 끝까지 돕고 · 이야기를 듣고 · 함께 먹고 연주하면</b> 오릅니다.<br>합주 게이지에도 인연 하나가 한 겹씩 더해집니다.</p>
      </div>`;
    const btn = this.bondEl.querySelector('[data-close]');
    if (btn && btn.addEventListener) btn.addEventListener('click', () => this.closePanel());
  },

  openBonds() {
    if (this.panel === 'bonds') { this.closePanel(); return; }
    this.closePanel();
    this.panel = 'bonds';
    this.game.paused = true;
    this.renderBonds();
    this.bondEl.classList.add('show');
    Sound.play('select');
  },

  renderBonds() {
    const box = document.getElementById('bond-list');
    if (!box || typeof Story === 'undefined') return;
    const rows = Story.bondList();
    const sum = rows.filter(r => r.tier > 0).length;
    const sumEl = document.getElementById('bond-sum');
    if (sumEl) sumEl.textContent = `${sum}/9명 · 합주 ${Story.bondGauge()}/45`;
    box.innerHTML = rows.map(r => {
      const pips = [1, 2, 3].map(i =>
        `<i class="bond-pip${r.tier >= i ? ' on' : ''}" style="--bc:${r.color}"></i>`).join('');
      const nextLine = r.tier >= 3 ? '최고 단계' : `다음 · ${r.next.effect} — ${r.nextCond}`;
      return `<div class="bond-card${r.open ? '' : ' locked'}${r.tier > 0 ? ' met' : ''}" style="--bc:${r.color}">
        <div class="bond-face">${r.portrait ? `<img src="assets/${r.portrait}.webp" alt="">` : `<span class="bond-initial">${r.name.slice(0, 1)}</span>`}</div>
        <div class="bond-main">
          <div class="bond-name"><b>${r.name}</b><em>${r.role}</em><span>${pips}</span></div>
          <div class="bond-tier">${r.tier > 0 ? `${r.tier}단계 · ${r.tierName}` : (r.open ? '아직 모름' : '아직 만나지 못함')}</div>
          <div class="bond-effect">${r.tier > 0 ? r.effect : ''}</div>
          <div class="bond-next">${nextLine}</div>
        </div>
      </div>`;
    }).join('');
  },

  /* ---------------- 3번 — 내 집 (가구 · 텃밭 · 트로피) ---------------- */
  buildHome() {
    if (!this.homeEl) return;
    this.homeEl.innerHTML = `
      <div class="win-title home-title">
        <span>내 집 — 유준의 오두막</span>
        <button class="win-close" data-close="1">✕</button>
      </div>
      <div class="win-body home-body">
        <div class="home-tabs">
          <button data-home-tab="furn">가구</button>
          <button data-home-tab="garden">텃밭</button>
          <button data-home-tab="trophy">트로피</button>
        </div>
        <div class="home-scroll" id="home-scroll"></div>
        <div class="my-meso"><span class="coin"></span> 내 메소 <b class="my-meso-v">0</b></div>
      </div>`;
    const close = this.homeEl.querySelector('[data-close]');
    if (close && close.addEventListener) close.addEventListener('click', () => this.closePanel());
    this.homeEl.querySelectorAll('[data-home-tab]').forEach(b => {
      if (b.addEventListener) b.addEventListener('click', () => {
        this.homeTab = b.dataset.homeTab;
        this.homePlot = -1;
        this.renderHome();
      });
    });
    this.renderHome();
  },

  /** H 키 / 문 앞 / 텃밭 앞 — tab 을 주면 그 탭으로, plot 을 주면 텃밭 탭에서 그 칸을 강조 */
  openHome(tab, plot) {
    if (this.panel === 'home' && !tab) { this.closePanel(); return; }
    this.closePanel();
    this.panel = 'home';
    this.game.paused = true;
    this.homeTab = tab || this.homeTab || 'furn';
    this.homePlot = (plot === undefined || plot === null) ? -1 : plot;
    if (this.homePlot >= 0) this.homeTab = 'garden';
    this.renderHome();
    if (this.homeEl) this.homeEl.classList.add('show');
    Sound.play('select');
  },

  homeTimeText(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    return m > 0 ? `${m}분 ${String(s % 60).padStart(2, '0')}초` : `${s}초`;
  },

  renderHome() {
    if (!this.homeEl) return;
    const scroll = document.getElementById('home-scroll');
    if (!scroll) return;
    const p = this.game.player;
    p.home = normalizeHome(p.home);
    const tab = this.homeTab || 'furn';
    this.homeEl.querySelectorAll('[data-home-tab]').forEach(b => {
      if (b.classList) b.classList.toggle('active', b.dataset.homeTab === tab);
    });
    let html = '';
    if (tab === 'furn') html = this.homeFurnHtml(p);
    else if (tab === 'garden') html = this.homeGardenHtml(p);
    else html = this.homeTrophyHtml(p);
    scroll.innerHTML = html;
    const meso = this.homeEl.querySelector('.my-meso-v');
    if (meso) meso.textContent = fmt(p.meso);
    scroll.querySelectorAll('[data-furn-buy]').forEach(b => {
      if (b.addEventListener) b.addEventListener('click', () => this.buyFurniture(b.dataset.furnBuy));
    });
    scroll.querySelectorAll('[data-furn-place]').forEach(b => {
      if (b.addEventListener) b.addEventListener('click', () => this.placeFurniture(b.dataset.furnPlace));
    });
    scroll.querySelectorAll('[data-furn-remove]').forEach(b => {
      if (b.addEventListener) b.addEventListener('click', () => this.removeFurniture(b.dataset.furnRemove));
    });
    scroll.querySelectorAll('[data-plot-select]').forEach(b => {
      if (b.addEventListener) b.addEventListener('click', () => { this.homePlot = Number(b.dataset.plotSelect); this.renderHome(); });
    });
    scroll.querySelectorAll('[data-plot-plant]').forEach(b => {
      if (b.addEventListener) b.addEventListener('click', () => this.plantSeed(Number(b.dataset.plotPlant), b.dataset.seed));
    });
    scroll.querySelectorAll('[data-plot-water]').forEach(b => {
      if (b.addEventListener) b.addEventListener('click', () => this.waterPlot(Number(b.dataset.plotWater)));
    });
    scroll.querySelectorAll('[data-plot-harvest]').forEach(b => {
      if (b.addEventListener) b.addEventListener('click', () => this.harvestPlot(Number(b.dataset.plotHarvest)));
    });
  },

  homeFurnHtml(p) {
    let html = '<p class="home-lead">가구를 사서 슬롯에 배치합니다. 같은 슬롯에는 하나만 놓을 수 있고, 다른 가구로 교체할 수 있습니다.</p>';
    for (const slot of HOME_SLOTS) {
      const cur = p.home.furn[slot.id] || null;
      const items = FURNITURE_IDS.filter(id => FURNITURE[id].slot === slot.id);
      html += `<h4 class="shop-section-title">${slot.name}${cur ? ` · ${FURNITURE[cur].name} 배치 중` : ' · 비어 있음'}</h4><div class="home-furn-grid">`;
      for (const id of items) {
        const it = FURNITURE[id];
        const owned = p.home.owned.includes(id);
        const placed = cur === id;
        const action = placed
          ? `<button data-furn-remove="${slot.id}">빼기</button>`
          : owned
            ? `<button data-furn-place="${id}">배치</button>`
            : `<button data-furn-buy="${id}"${p.meso < it.price ? ' disabled' : ''}>구매</button>`;
        html += `<article class="home-furn-card${placed ? ' placed' : ''}${owned ? ' owned' : ''}">
          <div class="home-furn-emoji" style="--furn:${it.color}">${it.icon}</div>
          <b>${it.name}</b><span>${it.desc}</span>
          <em>${placed ? '배치 중' : owned ? '보유 중' : `${fmt(it.price)} 메소`}</em>${action}
        </article>`;
      }
      html += '</div>';
    }
    return html;
  },

  homeGardenHtml(p) {
    const now = Date.now();
    let html = '<p class="home-lead">텃밭 6칸 — 씨앗을 심고 물을 주면 빨리 자랍니다. 실제 시간이 흐르고, 몬스터를 처치해도 조금씩 자랍니다.</p>';
    /* 씨앗 보유 */
    const ownedSeeds = SEED_IDS.filter(id => p.seeds && p.seeds[id] > 0);
    html += '<div class="mat-bank">' + (ownedSeeds.length
      ? ownedSeeds.map(id => `<span class="mat-chip"><i>${ICON_SVG[SEEDS[id].icon] || ''}</i>${SEEDS[id].name.replace(' 씨앗', '')}<b>${p.seeds[id]}</b></span>`).join('')
      : '<span class="mat-chip dim">씨앗이 없습니다 — 덕팔 상점의 "텃밭 씨앗"에서 사세요</span>') + '</div>';

    /* 선택한 칸 */
    const sel = this.homePlot >= 0 ? Math.min(HOME_PLOTS - 1, this.homePlot) : -1;
    if (sel >= 0) html += this.homePlotHtml(p, sel, now);
    html += '<div class="home-plots">';
    for (let i = 0; i < HOME_PLOTS; i++) {
      const plot = p.home.garden[i];
      const ready = plot && Home.ready(plot, now);
      const pr = plot ? Home.progress(plot, now) : 0;
      html += `<button class="home-plot${sel === i ? ' sel' : ''}${ready ? ' ready' : ''}" data-plot-select="${i}">
        <b>${i + 1}번 칸</b>
        <span>${plot ? (ready ? '수확 가능' : `${Math.round(pr * 100)}%`) : '비어 있음'}</span>
        <i class="home-plot-bar"><u style="width:${Math.round(pr * 100)}%;background:${plot ? SEEDS[plot.seed].color : 'transparent'}"></u></i>
      </button>`;
    }
    html += '</div>';
    return html;
  },

  homePlotHtml(p, i, now) {
    const plot = p.home.garden[i];
    let html = `<div class="home-plot-detail"><h4>${i + 1}번 칸</h4>`;
    if (!plot) {
      const ownedSeeds = SEED_IDS.filter(id => p.seeds && p.seeds[id] > 0);
      html += ownedSeeds.length
        ? `<span>심을 씨앗을 고르세요</span><div class="home-seed-row">` + ownedSeeds.map(id =>
          `<button data-plot-plant="${i}" data-seed="${id}"><i>${ICON_SVG[SEEDS[id].icon] || ''}</i>${SEEDS[id].name}<em>${SEEDS[id].desc}</em></button>`).join('') + '</div>'
        : '<span>씨앗이 없습니다. 덕팔 상점 → 구매 → 텃밭 씨앗에서 사요.</span>';
    } else {
      const def = SEEDS[plot.seed];
      const pr = Home.progress(plot, now);
      const ready = pr >= 1;
      const left = Math.max(0, def.grow - Home.elapsed(plot, now));
      html += `<div class="home-plot-row"><i>${ICON_SVG[def.icon] || ''}</i><b>${MATERIALS[def.crop].name}</b></div>`;
      if (ready) html += `<span class="home-ready-text">다 익었습니다 — 수확하세요!</span><button class="big-btn" data-plot-harvest="${i}">수확하기 (${MATERIALS[def.crop].name})</button>`;
      else {
        html += `<span>${plot.watered ? '물을 준 밭 — 성장 1.6배' : '물을 주면 성장이 빨라집니다'} · 남은 시간 약 ${this.homeTimeText(left)}</span>`;
        html += plot.watered
          ? '<button class="big-btn" disabled>물 주기 완료</button>'
          : `<button class="big-btn" data-plot-water="${i}">물 주기</button>`;
      }
    }
    html += '</div>';
    return html;
  },

  homeTrophyHtml(p) {
    const list = Trophy.list(p).filter(t => t.unlocked);
    const bonus = Trophy.bonus(p);
    const parts = [];
    if (bonus.hp) parts.push(`최대HP +${bonus.hp}`);
    if (bonus.atk) parts.push(`공격력 +${bonus.atk}`);
    if (bonus.crit) parts.push(`크리티컬 +${Math.round(bonus.crit * 100)}%p`);
    if (bonus.exp) parts.push(`경험치 +${Math.round(bonus.exp * 100)}%`);
    let html = `<p class="home-lead">보스를 처치하면 트로피가 해금되고 집 선반에 전시됩니다. 전시 중인 트로피의 보너스는 항상 적용됩니다.</p>
      <div class="home-trophy-sum">전시 ${list.length} / ${TROPHIES.length} · 보너스 ${parts.length ? parts.join(' · ') : '없음'}</div><div class="home-trophy-grid">`;
    for (const t of TROPHIES) {
      const on = list.some(x => x.id === t.id);
      html += `<article class="home-trophy-card${on ? ' on' : ''}" style="--tcol:${t.color}">
        <div class="home-trophy-icon">${on ? '★' : '☆'}</div>
        <b>${on ? t.name : '? ? ?'}</b>
        <span>${on ? t.bonusText : '해당 보스를 처치하면 해금됩니다'}</span>
        <em>${on ? t.line : ''}</em>
      </article>`;
    }
    html += '</div>';
    return html;
  },

  buyFurniture(id) {
    const p = this.game.player;
    const item = FURNITURE[id];
    if (!Home.buy(p, id)) {
      this.toast(item && p.meso < item.price ? '메소가 부족합니다' : '이미 보유한 가구입니다', '#ffb3b3');
      Sound.play('deny');
      return false;
    }
    Sound.play('buy');
    this.toast(`${item.name} 구매 완료 (-${fmt(item.price)} 메소)`, '#ffe6a3');
    this.game.saveGame();
    this.renderHome();
    return true;
  },

  placeFurniture(id) {
    const p = this.game.player;
    const item = FURNITURE[id];
    if (!Home.place(p, id)) { this.toast('배치할 수 없습니다', '#ffb3b3'); Sound.play('deny'); return false; }
    Sound.play('select');
    this.toast(`${item.name}을(를) ${HOME_SLOTS.find(s => s.id === item.slot).name}에 배치했습니다`, '#ffe6a3');
    this.game.saveGame();
    this.renderHome();
    return true;
  },

  removeFurniture(slot) {
    const p = this.game.player;
    if (!Home.remove(p, slot)) return false;
    Sound.play('select');
    this.toast('가구를 빼 두었습니다 (소유는 유지)', '#dcefff');
    this.game.saveGame();
    this.renderHome();
    return true;
  },

  buySeed(id, n) {
    const p = this.game.player;
    const seed = SEEDS[id];
    const count = Math.max(1, Math.floor(Number(n) || 1));
    if (!seed) return false;
    const total = seed.price * count;
    if (p.meso < total) { this.toast('메소가 부족합니다', '#ffb3b3'); Sound.play('deny'); return false; }
    p.meso -= total;
    p.seeds = p.seeds || {};
    p.seeds[id] = (p.seeds[id] || 0) + count;
    Sound.play('buy');
    this.toast(`${seed.name} ${count}개 구매 (-${fmt(total)} 메소)`, '#ffe6a3');
    this.refresh();
    this.game.saveGame();
    if (this.panel === 'shop' && this.activeNpc) this.renderNpc(this.activeNpc);
    if (this.panel === 'home') this.renderHome();
    return true;
  },

  plantSeed(plot, seedId) {
    const p = this.game.player;
    if (!Home.plant(p, plot, seedId)) {
      this.toast('심을 수 없습니다 (씨앗 부족 또는 이미 심음)', '#ffb3b3');
      Sound.play('deny');
      return false;
    }
    Sound.play('gather');
    this.toast(`${SEEDS[seedId].name}을(를) ${plot + 1}번 칸에 심었습니다`, '#b6ffc8');
    this.game.addSparkle(this.game.player.x, this.game.player.y - 20, '#b6ffc8', 10);
    this.game.saveGame();
    this.renderHome();
    return true;
  },

  waterPlot(plot) {
    const p = this.game.player;
    if (!Home.water(p, plot)) { this.toast('지금은 물을 줄 수 없습니다', '#ffb3b3'); Sound.play('deny'); return false; }
    Sound.play('splash');
    this.toast('물을 주었습니다 — 성장이 1.6배 빨라집니다', '#8fd8ff');
    this.game.saveGame();
    this.renderHome();
    return true;
  },

  harvestPlot(plot) {
    const p = this.game.player;
    const got = Home.harvest(p, plot);
    if (!got) { this.toast('아직 다 익지 않았습니다', '#ffb3b3'); Sound.play('deny'); return false; }
    const mat = MATERIALS[got.crop];
    Sound.play('catch');
    this.toast(`${mat.name} ${got.n}개 수확! (보유 ${p.matCount(got.crop)})`, mat.color);
    this.game.addSparkle(this.game.player.x, this.game.player.y - 40, mat.color, 18);
    this.game.addFloat(this.game.player.x, this.game.player.y - 84, `${mat.name} +${got.n}`, mat.color, 15);
    if (this.game.recordMaterialDex) this.game.recordMaterialDex(got.crop);
    this.game.saveGame();
    this.renderHome();
    return true;
  },

  /* ---------------- 제작대 / 요리솥 ---------------- */
  buildCraft() {
    this.craftEl.innerHTML = `
      <div class="win-title craft-title">
        <span>제작대 &amp; 요리솥</span>
        <button class="win-close" data-close="1">✕</button>
      </div>
      <div class="win-body craft-body">
        <div class="mat-bank" id="mat-bank"></div>
        <div class="craft-list" id="craft-list"></div>
        <p class="tip">재료는 <b>낚시(F)</b> · <b>채집(F)</b> · <b>몬스터 전리품</b>으로 모읍니다. 완성한 요리는 <b>3</b> 키 또는 인벤토리에서 섭취합니다.</p>
      </div>`;
    const btn = this.craftEl.querySelector('[data-close]');
    if (btn && btn.addEventListener) btn.addEventListener('click', () => this.closePanel());
    this.renderCraft();
  },

  canCraft(r) {
    const p = this.game.player;
    if (this.recipeLocked(r)) return false;
    return Object.keys(r.mats).every(id => p.matCount(id) >= r.mats[id]);
  },

  /** 붕어구이는 2장에서 낚시를 배운 뒤 열린다 — 1장 첫 요리는 버섯 스튜 */
  recipeLocked(r) {
    if (!r || r.unlock !== 'ch2') return false;
    const s = this.game.player.story;
    if (!s || typeof Story === 'undefined') return false;
    return !(s.ch >= 2 || Story.isCleared(1));
  },

  renderCraft() {
    if (!this.craftEl) return;
    const p = this.game.player;
    const list = document.getElementById('craft-list');
    if (!list) return;
    let html = '';
    for (const grp of RECIPE_GROUPS) {
      html += `<div class="craft-group"><span>${grp.label}</span></div>`;
      for (const r of RECIPES.filter(x => x.group === grp.id)) {
        const locked = this.recipeLocked(r);
        const can = this.canCraft(r);
        const mats = Object.keys(r.mats).map(id => {
          const have = p.matCount(id), need = r.mats[id];
          return `<span class="${have >= need ? 'ok' : 'no'}" data-tip="mat:${id}">${MATERIALS[id].short} ${have}/${need}</span>`;
        }).join(' <em>·</em> ');
        const have = r.out.food ? p.foodCount(r.out.food) : (r.out.item ? p.itemCount(r.out.item) : p.potions[r.out.potion]);
        const haveLabel = r.out.food || r.out.item ? `보유 ${have || 0}` : '';
        const tipSpec = r.out.food ? 'food:' + r.out.food : r.out.item ? 'item:' + r.out.item : r.out.potion ? 'potion:' + r.out.potion : '';
        html += `
          <div class="recipe${(can || locked) ? '' : ' lack'}${locked ? ' locked' : ''}"${tipSpec ? ` data-tip="${tipSpec}"` : ''}>
            <div class="r-icon">${ICON_SVG[r.icon] || ''}</div>
            <div class="r-info">
              <b>${r.name}${haveLabel ? `<i class="r-own">${haveLabel}</i>` : ''}</b>
              <span class="r-desc">${locked ? '2장에서 낚시를 배우면 만들 수 있습니다.' : r.desc}</span>
              <span class="r-mats">${mats}</span>
            </div>
            <button data-craft="${r.id}"${can ? '' : ' disabled'}>${locked ? '잠김' : '제작'}</button>
          </div>`;
      }
    }
    list.innerHTML = html;
    list.querySelectorAll('[data-craft]').forEach(b => {
      if (!b.addEventListener) return;
      b.addEventListener('click', () => this.game.craft(b.dataset.craft));
    });
    const bank = document.getElementById('mat-bank');
    if (bank) {
      const own = Object.keys(MATERIALS).filter(id => p.matCount(id) > 0);
      bank.innerHTML = own.length
        ? own.map(id => `<span class="mat-chip" data-tip="mat:${id}"><i>${ICON_SVG[MATERIALS[id].icon] || ''}</i>${MATERIALS[id].short}<b>${p.matCount(id)}</b></span>`).join('')
        : '<span class="mat-chip dim">아직 모은 재료가 없습니다 — 낚시와 채집으로 모아 보세요</span>';
    }
  },

  openCraft() {
    if (this.panel === 'craft') { this.closePanel(); return; }
    this.closePanel();
    this.panel = 'craft';
    this.game.paused = true;
    this.renderCraft();
    this.craftEl.classList.add('show');
    Sound.play('select');
  },

  eatFood(id) {
    const p = this.game.player;
    if (!FOODS[id]) return;
    if (p.eatFood(id, this.game)) {
      this.refresh();
      this.game.saveGame();
    }
  },

  /* ---------------- 1차 전직 ---------------- */
  buildJob() {
    if (!this.jobEl) return;
    this.jobEl.innerHTML = `
      <div class="win-title job-title">
        <span>1차 전직 · 직업 선택</span>
        <button class="win-close" data-close="1">✕</button>
      </div>
      <div class="win-body job-body" id="job-body"></div>`;
    const btn = this.jobEl.querySelector('[data-close]');
    if (btn && btn.addEventListener) btn.addEventListener('click', () => this.closePanel());
  },

  openJobSelect() {
    if (this.panel === 'job') { this.closePanel(); return; }
    this.closePanel();
    this.panel = 'job';
    this.game.paused = true;
    this.renderJob();
    this.jobEl.classList.add('show');
    Sound.play('select');
  },

  renderJob() {
    const body = document.getElementById('job-body');
    if (!body) return;
    const p = this.game.player;
    const canJob = p.level >= JOB_LEVEL;
    const cards = JOB_IDS.map(id => {
      const j = JOBS[id];
      const cur = p.job === id;
      const skills = j.skills.map(s =>
        `<li><b class="sk-key">${s.key}</b> <span class="sk-name">${s.name}</span>
          <span class="sk-meta">MP ${s.mp} · ${s.cd}초</span><br><em>${s.desc}</em></li>`).join('');
      return `
        <div class="job-card${cur ? ' current' : ''}" style="--jc:${j.color}">
          <div class="job-head">
            <div class="job-emblem">${this.jobEmblem(id)}</div>
            <div class="job-name">${j.name}</div>
            <div class="job-tag">${j.tag}</div>
          </div>
          <p class="job-desc">${j.desc}</p>
          <div class="job-bonus">${j.bonusText}</div>
          <ul class="job-skills">${skills}</ul>
          ${cur
            ? '<button class="job-pick" disabled>현재 직업</button>'
            : `<button class="job-pick" data-job="${id}"${canJob ? '' : ' disabled'}>${p.job ? '이 직업으로 변경' : '전직하기'}</button>`}
        </div>`;
    }).join('');

    /* 3-1단계 — 2차 전직 카드 (1차 직업을 고른 뒤에만) */
    let secondHtml = '';
    if (p.job) {
      const j2id = job2For(p.job);
      const j2 = j2id ? JOBS2[j2id] : null;
      if (j2) {
        const cur = p.job2 === j2.id;
        const canJob2 = p.level >= JOB2_LEVEL;
        secondHtml = `
          <div class="job2-section">
            <div class="job2-head">
              <b>2차 전직</b>
              <span>${canJob2 ? `${p.jobData.name} → ${j2.name}` : `Lv.${JOB2_LEVEL}부터 가능 (현재 Lv.${p.level})`}</span>
            </div>
            <div class="job-card job2-card${cur ? ' current' : ''}${canJob2 ? '' : ' locked'}" style="--jc:${j2.color}">
              <div class="job-head">
                <div class="job-emblem">${this.jobEmblem(j2.id)}</div>
                <div class="job-name">${j2.name}</div>
                <div class="job-tag">${j2.tag}</div>
              </div>
              <p class="job-desc">${j2.desc}</p>
              <div class="job-bonus">패시브 · ${j2.passiveText}</div>
              <ul class="job-skills">
                <li><b class="sk-key">${j2.skill.key}</b> <span class="sk-name">${j2.skill.name}</span>
                  <span class="sk-meta">MP ${j2.skill.mp} · ${j2.skill.cd}초</span><br><em>${j2.skill.desc}</em></li>
              </ul>
              ${cur
                ? '<button class="job-pick" disabled>2차 전직 완료</button>'
                : `<button class="job-pick" data-job2="${j2.id}"${canJob2 ? '' : ' disabled'}>${canJob2 ? '2차 전직하기' : `Lv.${JOB2_LEVEL} 필요`}</button>`}
            </div>
          </div>`;
      }
    }

    /* 3차 — 3차 전직 카드 (2차 직업을 고른 뒤에만) */
    let thirdHtml = '';
    if (p.job2 && typeof JOBS3 !== 'undefined') {
      const j3id = job3For(p.job2);
      const j3 = j3id ? JOBS3[j3id] : null;
      if (j3) {
        const cur3 = p.job3 === j3.id;
        const canJob3 = p.level >= JOB3_LEVEL;
        thirdHtml = `
          <div class="job3-section">
            <div class="job2-head">
              <b>3차 전직</b>
              <span>${canJob3 ? `${p.job2Data.name} → ${j3.name}` : `Lv.${JOB3_LEVEL}부터 가능 (현재 Lv.${p.level})`}</span>
            </div>
            <div class="job-card job3-card${cur3 ? ' current' : ''}${canJob3 ? '' : ' locked'}" style="--jc:${j3.color}">
              <div class="job-head">
                <div class="job-emblem">${this.jobEmblem(j3.id)}</div>
                <div class="job-name">${j3.name}</div>
                <div class="job-tag">${j3.tag}</div>
              </div>
              <p class="job-desc">${j3.desc}</p>
              <div class="job-bonus">패시브 · ${j3.passiveText}</div>
              <ul class="job-skills">
                <li><b class="sk-key ult">${j3.ultimate.key}</b> <span class="sk-name">${j3.ultimate.name}</span>
                  <span class="sk-meta">MP ${j3.ultimate.mp} · ${j3.ultimate.cd}초</span><br><em>${j3.ultimate.desc}</em></li>
              </ul>
              ${cur3
                ? '<button class="job-pick" disabled>3차 전직 완료</button>'
                : `<button class="job-pick" data-job3="${j3.id}"${canJob3 ? '' : ' disabled'}>${canJob3 ? '3차 전직하기' : `Lv.${JOB3_LEVEL} 필요`}</button>`}
            </div>
          </div>`;
      }
    }

    body.innerHTML = `
      <div class="job-top">
        <span class="job-lv">LV ${p.level}</span>
        <span class="job-cur">현재: <b style="color:${p.jobColor}">${p.jobName}</b></span>
        <span class="job-req">${canJob ? '직업을 고르면 외형·무기·스탯에 반영됩니다' : `Lv.${JOB_LEVEL}부터 전직할 수 있습니다`}</span>
      </div>
      <div class="job-cards">${cards}</div>
      ${secondHtml}
      ${thirdHtml}
      <p class="tip">직업 스킬은 <b>R</b>·<b>T</b>, 2차 전직 스킬은 <b>Y</b>, 3차 궁극기는 <b>U</b> 키로 사용합니다. HUD 슬롯에 쿨타임이 표시되고, 언제든 다시 전직할 수 있습니다.</p>`;
    body.querySelectorAll('[data-job]').forEach(b => {
      if (!b.addEventListener) return;
      b.addEventListener('click', () => this.game.chooseJob(b.dataset.job));
    });
    body.querySelectorAll('[data-job2]').forEach(b => {
      if (!b.addEventListener) return;
      b.addEventListener('click', () => this.game.chooseJob2(b.dataset.job2));
    });
    body.querySelectorAll('[data-job3]').forEach(b => {
      if (!b.addEventListener) return;
      b.addEventListener('click', () => this.game.chooseJob3(b.dataset.job3));
    });
  },

  jobEmblem(id) {
    if (id === 'warrior') return `<svg viewBox="0 0 40 40"><path d="M8 32 L26 8 L32 8 L32 14 L14 38 Z" fill="#e8eef8"/><rect x="6" y="28" width="10" height="4" rx="2" fill="#c9a24a" transform="rotate(45 11 30)"/><rect x="20" y="6" width="4" height="10" fill="#ffd9a0" opacity=".8"/></svg>`;
    if (id === 'archer') return `<svg viewBox="0 0 40 40"><path d="M10 6 Q34 20 10 34" stroke="#7fe0a0" stroke-width="3" fill="none"/><path d="M10 6 L10 34" stroke="#dcefff" stroke-width="1.4"/><path d="M6 20 L34 20" stroke="#ffe06a" stroke-width="2"/><path d="M34 20 L28 16 L28 24 Z" fill="#ffe06a"/></svg>`;
    if (id === 'knight') return `<svg viewBox="0 0 40 40"><path d="M9 33 L27 9 L33 9 L33 15 L15 39 Z" fill="#fff4d6"/><rect x="27" y="5" width="8" height="4" rx="1" fill="#ffd06a"/><path d="M20 4 L22 9 L27 11 L22 13 L20 18 L18 13 L13 11 L18 9 Z" fill="#ffe6a0"/><path d="M14 10 L26 34" stroke="#ffd06a" stroke-width="2.4" opacity=".5"/></svg>`;
    if (id === 'ranger') return `<svg viewBox="0 0 40 40"><path d="M9 5 Q33 20 9 35" stroke="#8cf0b8" stroke-width="3" fill="none"/><path d="M9 6 L9 34" stroke="#eafff2" stroke-width="1.4"/><path d="M7 20 L36 20" stroke="#bfffe0" stroke-width="1.6"/><path d="M36 20 L30 16 L30 24 Z" fill="#bfffe0"/><path d="M18 6 L19 10 L23 11 L19 12 L18 16 L17 12 L13 11 L17 10 Z" fill="#ffffff"/></svg>`;
    if (id === 'wizard') return `<svg viewBox="0 0 40 40"><path d="M20 3 L23 14 L34 20 L23 26 L20 37 L17 26 L6 20 L17 14 Z" fill="#c8a8ff"/><circle cx="20" cy="20" r="4.6" fill="#ffffff"/><path d="M8 8 L10 12 L14 14 L10 16 L8 20 L6 16 L2 14 L6 12 Z" fill="#e8d8ff"/></svg>`;
    if (id === 'paladin') return `<svg viewBox="0 0 40 40"><path d="M20 2 L24 10 L33 12 L26 19 L28 29 L20 25 L12 29 L14 19 L7 12 L16 10 Z" fill="#ffe6a0"/><path d="M20 8 L23 18 L20 32 L17 18 Z" fill="#ffffff"/><circle cx="20" cy="17" r="3" fill="#fff8d8"/></svg>`;
    if (id === 'bowmaster') return `<svg viewBox="0 0 40 40"><path d="M8 4 Q36 20 8 36" stroke="#bfffe0" stroke-width="3.4" fill="none"/><path d="M8 5 L8 35" stroke="#f0fff6" stroke-width="1.5"/><path d="M4 20 L37 20" stroke="#ffffff" stroke-width="1.8"/><path d="M37 20 L30 15 L30 25 Z" fill="#ffffff"/><path d="M20 3 L21 8 L26 9 L21 10 L20 15 L19 10 L14 9 L19 8 Z" fill="#d8ffe8"/></svg>`;
    if (id === 'archmage') return `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="13" fill="none" stroke="#dcc8ff" stroke-width="2"/><path d="M20 4 L22 15 L33 20 L22 25 L20 36 L18 25 L7 20 L18 15 Z" fill="#dcc8ff"/><circle cx="20" cy="20" r="4" fill="#ffffff"/><circle cx="33" cy="8" r="2" fill="#f0e4ff"/><circle cx="7" cy="32" r="2" fill="#f0e4ff"/></svg>`;
    return `<svg viewBox="0 0 40 40"><path d="M20 4 L24 16 L36 20 L24 24 L20 36 L16 24 L4 20 L16 16 Z" fill="#c8a8ff"/><circle cx="20" cy="20" r="4" fill="#ffffff"/></svg>`;
  },

  /* ---------------- 수집 도감 ---------------- */
  buildDex() {
    if (!this.dexEl) return;
    this.dexEl.innerHTML = `
      <div class="win-title dex-title">
        <span>수집 도감</span>
        <button class="win-close" data-close="1">✕</button>
      </div>
      <div class="win-body dex-body" id="dex-body"></div>`;
    const btn = this.dexEl.querySelector('[data-close]');
    if (btn && btn.addEventListener) btn.addEventListener('click', () => this.closePanel());
  },

  openDex() {
    if (this.panel === 'dex') { this.closePanel(); return; }
    this.closePanel();
    this.panel = 'dex';
    this.game.paused = true;
    this.renderDex();
    this.dexEl.classList.add('show');
    Sound.play('dex');
  },

  renderDex() {
    const body = document.getElementById('dex-body');
    if (!body) return;
    const p = this.game.player;
    const totalAll = DEX_CATS.reduce((n, c) => n + Object.keys(DEX[c].entries).length, 0);
    let html = `
      <div class="dex-top">
        <span class="dex-total">등록 <b>${p.dexTotal()}</b> / ${totalAll}</span>
        <span class="dex-bonus">${p.dexBonusTotal() || '달성 보상 없음'}</span>
      </div>`;
    for (const cat of DEX_CATS) {
      const meta = DEX[cat];
      const ids = Object.keys(meta.entries);
      const got = p.dexCount(cat);
      html += `<div class="dex-cat">
        <div class="dex-cat-head" style="--dc:${meta.color}">
          <b>${meta.label}</b><span>${got}/${ids.length}</span>
        </div>
        <div class="dex-grid">`;
      for (const id of ids) {
        const own = (p.codex[cat] || {})[id] || 0;
        const e = meta.entries[id];
        html += own
          ? `<div class="dex-cell own" style="--dc:${meta.color}" title="${e.desc}">
              <b>${e.name}</b><span>×${own}</span><em>${e.desc}</em>
            </div>`
          : `<div class="dex-cell locked" title="아직 기록되지 않음">
              <b>? ? ?</b><span>-</span><em>${cat === 'bosses' ? '보스를 처치하면 기록됩니다' : cat === 'fish' ? '낚시로 잡으면 기록됩니다' : cat === 'monsters' ? '몬스터를 처치하면 기록됩니다' : '전리품을 얻으면 기록됩니다'}</em>
            </div>`;
      }
      html += '</div></div>';
    }
    html += '<div class="dex-rewards"><div class="dex-cat-head" style="--dc:#ffd84a"><b>달성 보상</b><span>영구 보너스</span></div>';
    for (const r of DEX_REWARDS) {
      const done = p.dexCount(r.cat) >= r.need;
      html += `<div class="dex-reward${done ? ' done' : ''}">
        <b>${done ? '✓' : '○'} ${r.name}</b>
        <span>${r.desc}</span>
        <em>${Math.min(p.dexCount(r.cat), r.need)}/${r.need}</em>
      </div>`;
    }
    html += '</div><p class="tip">몬스터 처치 · 낚시 · 전리품 획득 · 보스 처치가 자동으로 기록됩니다. B 키로 언제든 다시 열 수 있습니다.</p>';
    body.innerHTML = html;
  },

  /* ---------------- 의뢰 게시판 ---------------- */
  buildQuests() {
    if (!this.questsEl) return;
    this.questsEl.innerHTML = `
      <div class="win-title quest-title">
        <span>의뢰 게시판</span>
        <button class="win-close" data-close="1">✕</button>
      </div>
      <div class="win-body quest-body" id="quest-body"></div>`;
    const btn = this.questsEl.querySelector('[data-close]');
    if (btn && btn.addEventListener) btn.addEventListener('click', () => this.closePanel());
  },

  openQuests() {
    if (this.panel === 'quests') { this.closePanel(); return; }
    this.closePanel();
    this.panel = 'quests';
    this.game.paused = true;
    this.renderQuests();
    if (this.questsEl) this.questsEl.classList.add('show');
    Sound.play('select');
  },

  renderQuests() {
    const body = document.getElementById('quest-body');
    if (!body || typeof QuestSystem === 'undefined') return;
    const state = QuestSystem.state();
    const cards = QUESTS.map(q => {
      const status = QuestSystem.status(q);
      const active = state.active.find(a => a.id === q.id);
      const canClaim = QuestSystem.canClaim(q);
      const steps = q.steps.map((step, i) => {
        const done = active && i < active.index;
        const current = active && i === active.index;
        const progress = current ? ` (${active.progress}/${step.need})` : '';
        return `<div class="quest-step${done ? ' done' : current ? ' current' : ''}">${done ? '✓' : current ? '▸' : '○'} ${step.text}${progress}</div>`;
      }).join('');
      const rewards = [];
      if (q.rewards.meso) rewards.push(`메소 ${fmt(q.rewards.meso)}`);
      if (q.rewards.exp) rewards.push(`경험치 ${fmt(q.rewards.exp)}`);
      for (const id of Object.keys(q.rewards.mats || {})) rewards.push(`${MATERIALS[id].short} ×${q.rewards.mats[id]}`);
      for (const id of Object.keys(q.rewards.items || {})) rewards.push(`${ITEMS[id].name} ×${q.rewards.items[id]}`);
      let button = '';
      if (canClaim) button = `<button class="quest-action claim" data-claim="${q.id}">보상 받기</button>`;
      else if (status.id === 'available') button = `<button class="quest-action" data-accept="${q.id}">수락</button>`;
      else if (status.id === 'locked' || status.id === 'full') button = `<button class="quest-action" disabled>${status.id === 'full' ? '의뢰 3개 진행 중' : '선행 조건 필요'}</button>`;
      return `<article class="quest-card ${status.id}">
        <div class="quest-card-head"><div><small>${q.giver} 의뢰${q.repeatable ? ' · 반복' : ''}</small><h3>${q.title}</h3></div><b class="quest-status">${canClaim ? '완료 가능' : status.label}</b></div>
        <p>${q.desc}</p><div class="quest-steps">${steps}</div>
        <div class="quest-reward"><b>보상</b> ${rewards.join(' · ')}</div>${button}
      </article>`;
    }).join('');
    body.innerHTML = `<div class="quest-summary">진행 중 <b>${state.active.length}/3</b> · 의뢰를 완료하면 보상을 직접 받을 수 있습니다.</div>${cards}`;
    body.querySelectorAll('[data-accept]').forEach(b => b.addEventListener('click', () => QuestSystem.accept(b.dataset.accept)));
    body.querySelectorAll('[data-claim]').forEach(b => b.addEventListener('click', () => QuestSystem.claim(b.dataset.claim)));
  },

  /* ---------------- 모닥불 ---------------- */
  buildCampfire() {
    if (!this.fireEl) return;
    this.fireEl.innerHTML = `
      <div class="win-title fire-title">
        <span>🔥 모닥불</span>
        <button class="win-close" data-close="1">✕</button>
      </div>
      <div class="win-body fire-body" id="fire-body"></div>`;
    const btn = this.fireEl.querySelector('[data-close]');
    if (btn && btn.addEventListener) btn.addEventListener('click', () => this.closePanel());
  },

  openCampfire() {
    if (this.panel === 'campfire') { this.closePanel(); return; }
    this.closePanel();
    this.panel = 'campfire';
    this.game.paused = true;
    const pages = this.campfirePages();
    /* 2단계 — 제6장: 모닥불에서도 할아버지의 기억 한 조각 */
    if (typeof Story !== 'undefined' && Story.ch6Memory) {
      const mem = Story.ch6Memory('campfire');
      if (mem && pages) pages.push({ kind: 'story', text: `"${mem}"` });
    }
    this.beginDialog(pages, () => this.renderCampfire());
    this.renderCampfire();
    this.fireEl.classList.add('show');
    Sound.play('campfire');
    if (typeof Story !== 'undefined') {
      const s = this.game.player.story;
      if (s.ch === 1 && !s.fireRead) this.toast('모닥불에 작은 불씨가 살아났습니다', '#ffe9a6');
      Story.markCampfireRead();
    }
  },

  renderCampfire() {
    const body = document.getElementById('fire-body');
    if (!body || typeof Story === 'undefined') return;
    const p = this.game.player;
    const s = p.story;
    const ch = Story.chapter();
    const gs = Story.goals(ch, s);
    const pieceIds = Story.pieceIds();
    const canFinale = s.ch === 4 && !s.ending && Story.pieceCount() >= 3;
    const goalsHtml = gs.map(g => {
      const prog = g.need > 1 ? ` <em>${g.prog}/${g.need}</em>` : '';
      return `<li class="${g.done ? 'done' : ''}">${g.done ? '✓' : '○'} ${g.text}${prog}</li>`;
    }).join('');
    const pieceHtml = Object.keys(MELODY_PIECES).map(id => {
      const meta = MELODY_PIECES[id];
      const own = !!s.pieces[id];
      return `<span class="fire-piece${own ? ' own' : ''}" style="--pc:${meta.color}">
        ${own ? '♪' : '·'} ${meta.short}</span>`;
    }).join('');
    const playLabel = canFinale ? '합주 열기' : '멜로디 연주';
    const playSub = canFinale ? '세 조각으로 마을의 합주' : `모은 조각 ${pieceIds.length}개`;
    const townLv = Town.level(p);
    const townStage = TOWN_UPGRADES[townLv];
    const townNext = Town.next(p);
    const townHtml = `<section class="town-upgrade">
      <div class="town-upgrade-head"><small>마을 가꾸기</small><b>단계 ${townLv} · ${townStage.name}</b></div>
      <p class="town-now">지금: ${townStage.bonus && townStage.bonus.atk
        ? `영구 공격력 +${townStage.bonus.atk} · 최대HP +${townStage.bonus.hp}`
        : '영구 보너스 없음'}</p>
      ${townNext
        ? `<p>다음: ${townNext.name} · ${fmt(townNext.cost)} 메소<br><span>${townNext.benefit}</span></p>
           <button data-town-upgrade="1"${Town.canUpgrade(p) ? '' : ' disabled'}>업그레이드</button>`
        : '<span class="town-max">MAX</span>'}
    </section>`;
    /* 2단계 — 이야기 다시보기 (프롤로그~제6장) */
    const replayHtml = `<section class="fire-replay">
      <div class="town-upgrade-head"><small>이야기 다시보기</small><b>컷신 감상</b></div>
      <div class="replay-grid">
        ${(typeof Cutscene !== 'undefined' ? Cutscene.replayList(s) : []).map(it =>
          `<button data-replay="${it.id}"${it.unlocked ? '' : ' disabled'}>
            <b>${it.label.name}</b><span>${it.label.sub}</span>
          </button>`).join('')}
      </div>
    </section>`;

    body.innerHTML = `
      ${this.dialogSayHtml('say fire-say')}
      ${this.dialogHintHtml()}
      <div class="fire-status">
        <b>제${ch.n}장 · ${ch.title}</b>
        <span>${s.freePlay ? '새 계절 · 자유 플레이' : s.ch >= 9 ? (s.ch12Complete ? '새 계절 · 자유 플레이' : ch.where) : s.ch >= 5 ? (s.ch8Complete ? '다음 장 준비 중' : ch.where) : s.ending ? '합주 완료 · 자유 플레이' : ch.where}</span>
      </div>
      <ul class="fire-goals">${goalsHtml}</ul>
      <div class="fire-pieces">${pieceHtml}</div>
      <div class="fire-btns">
        <button data-fire="rest"><b>휴식</b><span>HP · MP 회복</span></button>
        <button data-fire="play"${pieceIds.length ? '' : ' disabled'}><b>${playLabel}</b><span>${playSub}</span></button>
      </div>
      ${townHtml}
      ${replayHtml}
      <p class="tip">모닥불 가까이에서 <b>↑</b> 또는 클릭으로 언제든 불을 지필 수 있습니다. 휴식하면 HP·MP가 모두 회복됩니다.</p>`;

    body.querySelectorAll('[data-fire]').forEach(btn => {
      if (!btn.addEventListener) return;
      btn.addEventListener('click', () => this.fireAction(btn.dataset.fire));
    });
    body.querySelectorAll('[data-town-upgrade]').forEach(btn => {
      if (!btn.addEventListener) return;
      btn.addEventListener('click', () => this.fireAction('upgrade'));
    });
    body.querySelectorAll('[data-replay]').forEach(btn => {
      if (!btn.addEventListener || btn.disabled) return;
      btn.addEventListener('click', () => this.startReplay(btn.dataset.replay));
    });
    this.bindDialogNext(body);
  },

  /* 모닥불 내레이션 — Space/Enter·클릭으로 한 장씩 */
  campfirePages() {
    if (typeof Story === 'undefined') return null;
    const s = this.game.player.story;
    const ch = Story.chapter();
    if (s.freePlay) {
      return [
        { kind: 'say', text: `"${Story.campfireLine()}"` },
        { kind: 'say', text: '새 계절 · 자유 플레이 — 마을은 이제 천천히 다음 소절을 기다립니다.' },
        { kind: 'say', text: '언제든 모닥불에 앉아 쉬고, 세 거점과 사람들을 다시 만나러 갈 수 있습니다.' }
      ];
    }
    if (s.ch >= 5) {
      const gs5 = Story.goals(ch, s);
      const left5 = gs5.filter(g => !g.done).length;
      const doneAll = (s.ch === 5 && s.ch5Complete) || (s.ch === 6 && s.ch6Complete) ||
        (s.ch === 7 && s.ch7Complete) || (s.ch === 8 && s.ch8Complete) ||
        (s.ch === 9 && s.ch9Complete) || (s.ch === 10 && s.ch10Complete) ||
        (s.ch === 11 && s.ch11Complete) || (s.ch === 12 && s.ch12Complete);
      return [
        { kind: 'say', text: `"${Story.campfireLine()}"` },
        { kind: 'say', text: `제${ch.n}장 · ${ch.title} — ${doneAll ? '이 장 완료 · 다음 장 준비 중' : ch.where}` },
        { kind: 'say', text: doneAll
          ? '이번 이야기의 목표를 모두 마쳤습니다. 불꽃이 조용히 다음 장을 기다립니다.'
          : (left5 ? `아직 남은 목표가 ${left5}개 있습니다. 불 앞에서 숨을 고르고 다시 나서 볼까요.` : '이번 장의 목표를 모두 마쳤습니다. 불꽃이 조용히 흔들립니다.') }
      ];
    }
    const gs = Story.goals(ch, s);
    const left = gs.filter(g => !g.done).length;
    return [
      { kind: 'say', text: `"${Story.campfireLine()}"` },
      { kind: 'say', text: `제${ch.n}장 · ${ch.title} — ${s.ch === 5 && s.ending ? '5장 진행 중' : s.ending ? '합주 완료 · 자유 플레이' : ch.where}` },
      { kind: 'say', text: left
        ? `아직 남은 목표가 ${left}개 있습니다. 불 앞에서 숨을 고르고 다시 나서 볼까요.`
        : '이번 장의 목표를 모두 마쳤습니다. 불꽃이 조용히 흔들립니다.' }
    ];
  },

  fireAction(kind) {
    const p = this.game.player;
    if (kind === 'rest') {
      const beforeHp = p.hp, beforeMp = p.mp;
      const restBuffs = Town.restBuff(p);
      for (const buff of restBuffs) p.applyBuff(buff);
      p.hp = p.maxHp;
      p.mp = p.maxMp;
      p.story.rest = (p.story.rest || 0) + 1;
      Sound.play('heal');
      this.game.addSparkle(p.x, p.y - 40, '#ffd9a0', 22);
      this.game.addFloat(p.x, p.y - 82, '휴식', '#ffd9a0', 16);
      const benefit = restBuffs.length
        ? ` · ${restBuffs.map(b => b.kind === 'atk' ? `공격력 +${b.value}` : `최대HP +${b.value}`).join(' · ')} (${restBuffs[0].time}초)`
        : '';
      this.toast(`모닥불 앞에서 쉬었습니다 (HP +${Math.round(p.hp - beforeHp)} · MP +${Math.round(p.mp - beforeMp)}${benefit})`, '#ffe9a6');
      this.game.saveGame();
      this.renderCampfire();
      return;
    }
    if (kind === 'upgrade') {
      const next = Town.next(p);
      if (!next) {
        this.toast('마을이 최고 단계입니다', '#ffe9a6');
        return false;
      }
      if (!Town.upgrade(p)) {
        this.toast(`메소가 부족합니다 (${fmt(next.cost)} 필요)`, '#ffb3b3');
        Sound.play('deny');
        return false;
      }
      Sound.play('buy');
      this.game.addSparkle(p.x, p.y - 60, '#ffd978', 18);
      const upBonus = TOWN_UPGRADES[next.lv].bonus || { atk: 0, hp: 0 };
      this.toast(`${TOWN_UPGRADES[next.lv].name} · 영구 공격력 +${upBonus.atk} · 최대HP +${upBonus.hp}`, '#ffe9a6');
      this.game.saveGame();
      this.refresh();
      this.renderCampfire();
      return true;
    }
    if (kind === 'play') {
      if (typeof Story === 'undefined' || !Story.pieceCount()) {
        this.toast('아직 모은 멜로디 조각이 없습니다', '#ffb3b3');
        Sound.play('deny');
        return;
      }
      const s = p.story;
      /* 2단계 — 제6장: 마지막 선율 완성 */
      if (s.ch === 6 && !s.ch6Complete) {
        if (!s.scoreFound) {
          this.toast('수호 단풍나무 아래에서 오래된 악보를 먼저 찾아보세요', '#ffd9a0');
          Sound.play('deny');
          return;
        }
        if (Story.canFinale6()) {
          Story.finale6();
          this.closePanel();
          return;
        }
        Story.playAtCampfire();
        this.toast(`할아버지의 기억 ${Story.memoryCount()}/3 — 마리·덕팔·모닥불을 둘러보세요`, '#ffe9a6');
        this.game.saveGame();
        this.renderCampfire();
        return;
      }
      if (s.ch === 4 && !s.ending && Story.pieceCount() >= 3) {
        Story.finale();
        this.closePanel();
        this.game.saveGame();
        return;
      }
      Story.playAtCampfire();
      if (s.ch === 5 && s.ch5Complete && !s.ch5AfterwordSeen) {
        this.dialogPages = this.campfirePages();
        this.dialogIdx = 0;
        s.ch5AfterwordSeen = true;
      }
      this.toast('멜로디 조각을 연주했습니다', '#ffe9a6');
      this.game.saveGame();
      this.renderCampfire();
    }
  },

  /* 2단계 — 이야기 다시보기: 모닥불 창에서 컷신을 다시 재생 */
  startReplay(id) {
    if (typeof Cutscene === 'undefined') return false;
    const s = this.game.player.story;
    if (!Cutscene.unlocked(id, s)) {
      this.toast('아직 열리지 않은 이야기입니다', '#ffd9a0');
      Sound.play('deny');
      return false;
    }
    this.closePanel();
    const after = id === 'ch6' ? () => { if (typeof Story !== 'undefined') Story.startCh6(); } : null;
    return Cutscene.play(id, { after });
  },

  /* ---------------- NPC 창 ---------------- */
  deliverFoodId() {
    if (typeof Story === 'undefined' || !this.game.player.story) return null;
    const s = this.game.player.story;
    const p = this.game.player;
    /* 1장 — 첫 요리 배달 = 버섯 스튜 (붕어는 2장 낚시 재료라 1장 목표에서 제외) */
    if (s.ch === 1 && !s.ending && (s.deliver || 0) < 1) {
      return (p.foods.mushroom_stew || 0) > 0 ? 'mushroom_stew' : null;
    }
    /* 4장 — 한 박 먼저: 온천 요리를 나누는 목표 */
    if (s.ch === 4 && !s.ending && (s.deliver || 0) < 1) {
      const ids = Object.keys(p.foods || {}).filter(id => FOODS[id] && (p.foods[id] || 0) > 0);
      if (!ids.length) return null;
      return ids.includes('mushroom_stew') ? 'mushroom_stew' : ids[0];
    }
    return null;
  },

  deliverFood(npc) {
    const id = this.deliverFoodId();
    if (!id || typeof Story === 'undefined') return false;
    const p = this.game.player;
    p.foods[id]--;
    if (p.foods[id] <= 0) delete p.foods[id];
    Sound.play('story');
    this.game.addSparkle(p.x, p.y - 46, '#ffe9a6', 18);
    this.game.addFloat(p.x, p.y - 86, `${FOODS[id].name} 전달`, '#ffe9a6', 15);
    this.toast((p.story && p.story.ch === 4) ? '온천수로 데운 한 그릇을 나눴습니다' : '따뜻한 한 접시를 건넸습니다', '#ffe9a6');
    Story.bump('deliver', 1);
    this.refresh();
    this.game.saveGame();
    this.closePanel();
    return true;
  },

  /* ---------------- 대화 페이지 (Space로 대사 넘기기) ---------------- */
  dialogPages: null,
  dialogIdx: 0,
  dialogRerender: null,

  beginDialog(pages, rerender) {
    this.dialogPages = (pages && pages.length) ? pages : null;
    this.dialogIdx = 0;
    this.dialogRerender = rerender || null;
  },

  /* 대화 모달이 열려 있고 넘길 대사가 남아 있는가 */
  dialogOpen() { return !!(this.panel && this.dialogPages && this.dialogPages.length); },

  dialogPage() {
    if (!this.dialogOpen()) return null;
    return this.dialogPages[Math.min(this.dialogIdx, this.dialogPages.length - 1)];
  },

  dialogHasNext() {
    return this.dialogOpen() && this.dialogIdx < this.dialogPages.length - 1;
  },

  /* Space/Enter → 다음 대사, 마지막 대사면 창 닫기 */
  dialogNext() {
    if (!this.dialogOpen()) return false;
    if (this.dialogHasNext()) {
      this.dialogIdx++;
      Sound.play('select');
      if (this.dialogRerender) this.dialogRerender();
      return true;
    }
    this.dialogPages = null;
    this.dialogRerender = null;
    Sound.play('select');
    /* 현지 NPC 창은 대화가 끝나도 열어 둔다 — 의뢰 카드와 '이야기 다시 듣기'가 남는다 */
    if (this.panel === 'local' && this.activeNpc) {
      this.renderLocal(this.activeNpc);
      return true;
    }
    this.closePanel();
    return true;
  },

  /* ---------------- 아이템 스펙 툴팁 (마우스 오버) ---------------- */
  tipEl: null,
  tipKey: '',

  initItemTips() {
    const stage = document.getElementById('stage');
    if (!stage || this.tipEl) return;
    /* 헤드리스 테스트의 가짜 document에는 createElement/appendChild가 없다 */
    if (typeof document.createElement !== 'function' || typeof stage.appendChild !== 'function') return;
    const tip = document.createElement('div');
    tip.id = 'itemtip';
    tip.className = 'item-tip';
    tip.setAttribute('aria-hidden', 'true');
    stage.appendChild(tip);
    this.tipEl = tip;

    const specAt = (e) => {
      let node = e && e.target;
      while (node && node !== stage) {
        if (node.getAttribute && node.getAttribute('data-tip')) return node.getAttribute('data-tip');
        node = node.parentNode;
      }
      return '';
    };
    stage.addEventListener('mouseover', (e) => this.hoverTip(specAt(e), e));
    stage.addEventListener('mousemove', (e) => {
      const spec = specAt(e);
      if (!spec) { if (this.tipEl.classList.contains('show')) this.hideTip(); return; }
      if (spec !== this.tipKey) this.hoverTip(spec, e);
      else this.placeTip(e.clientX, e.clientY);
    });
    stage.addEventListener('mouseout', (e) => {
      const from = specAt(e);
      const to = specAt({ target: e.relatedTarget });
      if (from && from !== to) this.hideTip();
    });
    stage.addEventListener('wheel', () => this.hideTip(), { passive: true });
  },

  hideTip() {
    this.tipKey = '';
    if (this.tipEl) this.tipEl.classList.remove('show');
  },

  hoverTip(spec, e) {
    if (!this.tipEl) return;
    if (!spec) { this.hideTip(); return; }
    /* 같은 카드 안에서 자식 요소로 커서가 옮겨가면 다시 그리지 않고 위치만 따른다 */
    if (spec === this.tipKey && this.tipEl.classList.contains('show')) { this.placeTip(e.clientX, e.clientY); return; }
    const html = this.tipHtml(spec);
    if (!html) { this.hideTip(); return; }
    this.tipKey = spec;
    this.tipEl.innerHTML = html;
    this.tipEl.classList.add('show');
    this.placeTip(e.clientX, e.clientY);
  },

  placeTip(clientX, clientY) {
    const tip = this.tipEl;
    const stage = document.getElementById('stage');
    if (!tip || !stage) return;
    const r = stage.getBoundingClientRect();
    const w = tip.offsetWidth || 200;
    const h = tip.offsetHeight || 120;
    let x = clientX - r.left + 16;
    let y = clientY - r.top + 14;
    if (x + w > r.width - 6) x = clientX - r.left - w - 14;
    if (y + h > r.height - 6) y = clientY - r.top - h - 12;
    x = Math.max(6, Math.min(x, r.width - w - 6));
    y = Math.max(6, Math.min(y, r.height - h - 6));
    tip.style.left = `${Math.round(x)}px`;
    tip.style.top = `${Math.round(y)}px`;
  },

  /** data-tip="kind:id" → 스펙 카드 HTML */
  tipHtml(spec) {
    const cut = String(spec || '').indexOf(':');
    if (cut < 0 || typeof ITEMS === 'undefined') return '';
    const kind = spec.slice(0, cut);
    const id = spec.slice(cut + 1);
    if (kind === 'item') return this.itemTipHtml(id);
    if (kind === 'food') return this.foodTipHtml(id);
    if (kind === 'mat') return this.matTipHtml(id);
    if (kind === 'potion') return this.potionTipHtml(id);
    if (kind === 'seed') return this.seedTipHtml(id);
    if (kind === 'petcos') return this.petCosTipHtml(id);
    if (kind === 'growth') return this.growthTipHtml(id);
    return '';
  },

  /** 내실 기여도 행 — 그 수치가 어디서 왔는지 풀어서 보여준다 */
  growthTipHtml(key) {
    const p = this.game && this.game.player;
    if (!p || typeof p.statBreakdown !== 'function') return '';
    const row = p.statBreakdown().rows.find(r => r.key === key);
    if (!row) return '';
    const lines = [];
    const num = (n) => (n > 0 ? `+${n}` : `${n}`);
    if (key === 'equip') {
      for (const slot of EQUIP_SLOTS) {
        const id = p.equip[slot];
        if (!id || !ITEMS[id]) continue;
        const b = p.enhBonusOf(id);
        const lv = p.enhLevel(id);
        lines.push(`${lv ? `+${lv} ` : ''}${ITEMS[id].name} — 공격력 ${ITEMS[id].atk + b.atk} · HP ${ITEMS[id].hp + b.hp}`);
      }
      if (!lines.length) lines.push('장착한 장비가 없습니다.');
      lines.push('무기 강화는 단계당 공격력 +3 · HP +3');
    } else if (key === 'dex') {
      for (const r of (typeof DEX_REWARDS !== 'undefined' ? DEX_REWARDS : [])) {
        if (p.dexCount(r.cat) < r.need) continue;
        lines.push(`${r.name} — ${r.desc}`);
      }
      if (!lines.length) lines.push('도감을 채우면 공격력·HP 보너스가 열립니다.');
      lines.push(`수집 ${p.dexTotal()}종`);
    } else if (key === 'trophy') {
      const list = (typeof Trophy !== 'undefined') ? Trophy.list(p) : [];
      for (const t of list) if (t.unlocked) lines.push(`${t.name} — ${t.bonusText}`);
      if (!lines.length) lines.push('보스를 잡아 트로피를 집에 전시하면 영구 보너스가 붙습니다.');
    } else if (key === 'town') {
      const up = TOWN_UPGRADES[p.townLv] || TOWN_UPGRADES[1];
      const next = (typeof Town !== 'undefined') ? Town.next(p) : null;
      lines.push(`${up.name} — ${up.benefit}`);
      if (next) lines.push(`다음 단계: ${next.name} · ${fmt(next.cost)} 메소`);
    } else if (key === 'buff') {
      for (const b of (p.buffs || [])) {
        lines.push(`${b.name || '버프'} — ${b.kind === 'maxhp' ? `최대HP +${b.value}` : `공격력 +${b.value}`} · ${Math.round(b.time)}초 남음`);
      }
      if (!lines.length) lines.push('요리를 먹거나 모닥불에서 쉬면 잠시 강해집니다.');
    } else if (key === 'job') {
      const j = p.jobData;
      if (j) lines.push(`${j.name} — ${j.bonusText}`);
      const j2 = p.job2Data, j3 = p.job3Data;
      if (j2) lines.push(`${j2.name} — ${j2.passiveText}`);
      if (j3) lines.push(`${j3.name} — ${j3.passiveText}`);
      if (!lines.length) lines.push(`Lv.${JOB_LEVEL}부터 전직할 수 있습니다.`);
    } else if (key === 'legacy') {
      lines.push(p.legacy && p.legacy.points
        ? `예전 세이브의 스탯 투자 ${p.legacy.points}점을 환산했습니다.`
        : '이전 세이브의 스탯 투자 기록이 없습니다.');
    } else {
      lines.push(`레벨 ${p.level} 기본 성장 — Lv.1당 공격력 +0.55 · HP +14`);
    }
    const body = lines.map(l => `<div class="tip-line">${l}</div>`).join('');
    return this.tipHead(row.label, '내실', '#8fd8ff') +
      this.tipRow('공격력', num(row.atk)) + this.tipRow('최대HP', num(row.hp)) + body;
  },

  tipHead(name, grade, color) {
    return `<div class="tip-head"${color ? ` style="--tc:${color}"` : ''}>` +
      `<span class="tip-grade">${grade}</span><b class="tip-name">${name}</b></div>`;
  },

  tipRow(label, value) {
    return `<div class="tip-row"><span>${label}</span><b>${value}</b></div>`;
  },

  /** 장비 — 이름·등급·부위·강화·모든 스펙·세트·가격·설명 */
  itemTipHtml(id) {
    const it = ITEMS[id];
    if (!it) return '';
    const p = this.game && this.game.player;
    const lv = p ? p.enhLevel(id) : 0;
    const eb = (typeof ENHANCE !== 'undefined') ? ENHANCE.bonus(id, lv) : { atk: 0, hp: 0 };
    const grade = ['일반', '고급', '희귀', '전설'][it.rare] || '일반';
    const gcol = it.rare >= 3 ? '#ffb84a' : it.rare === 2 ? '#ffd84a' : it.rare === 1 ? '#8fd8ff' : '#d8e4ee';
    const parts = [];
    parts.push(this.tipHead((lv ? `+${lv} ` : '') + it.name, grade, gcol));
    const sub = [EQUIP_SLOT_LABEL[it.slot] || it.slot];
    if (it.set && ITEM_SETS && ITEM_SETS[it.set]) sub.push(ITEM_SETS[it.set].name + ' 세트');
    if (it.job && JOBS && JOBS[it.job]) sub.push(JOBS[it.job].name + ' 전용');
    if (it.craftOnly) sub.push('제작 전용');
    if (p && p.equip && p.equip[it.slot] === id) sub.push('착용 중');
    if (p && p.inv && p.inv[id]) sub.push(`보유 ${p.inv[id]}개`);
    parts.push(`<div class="tip-sub">${sub.join(' · ')}</div>`);
    const rows = [];
    if (it.atk || eb.atk) rows.push(this.tipRow('공격력', `+${it.atk + eb.atk}`));
    if (it.hp || eb.hp) rows.push(this.tipRow('최대HP', `+${it.hp + eb.hp}`));
    if (lv) rows.push(this.tipRow('강화', `+${lv} (공격 +${eb.atk} · HP +${eb.hp})`));
    const opt = (typeof optText === 'function') ? optText(it.opt) : '';
    if (opt) rows.push(this.tipRow('특수 옵션', opt));
    if (rows.length) parts.push(`<div class="tip-stats">${rows.join('')}</div>`);
    if (it.set && ITEM_SETS && ITEM_SETS[it.set]) {
      const set = ITEM_SETS[it.set];
      const have = p ? set.pieces.filter(pid => (p.inv[pid] || 0) > 0 || (p.equip && Object.values(p.equip).includes(pid))).length : 0;
      const lines = set.bonuses.map(b => `<div class="tip-set${have >= b.need ? ' on' : ''}">${b.need}세트 · ${escapeHtml(b.text)}</div>`).join('');
      parts.push(`<div class="tip-setbox"><div class="tip-setname">${set.name} 세트 (${have}/${set.pieces.length})</div>${lines}</div>`);
    }
    const prices = [];
    if (it.price) prices.push(`구매 ${fmt(it.price)}`);
    const sell = (p && typeof Market !== 'undefined') ? Market.equipPrice(p, id) : 0;
    if (sell) prices.push(`판매 ${fmt(sell)}`);
    if (prices.length) parts.push(`<div class="tip-price">${prices.join(' · ')} 메소</div>`);
    if (it.desc) parts.push(`<div class="tip-desc">${escapeHtml(it.desc)}</div>`);
    if (p && p.inv && p.inv[id] > 0) {
      parts.push(`<div class="tip-foot">${p.equip && p.equip[it.slot] === id ? '클릭: 장착 해제' : '클릭: 장착'}</div>`);
    } else if (it.price) {
      parts.push(`<div class="tip-foot">상점에서 구매할 수 있습니다</div>`);
    }
    return parts.join('');
  },

  /** 요리 — 회복량·버프 효과·지속시간·판매가 */
  foodTipHtml(id) {
    const f = FOODS[id];
    if (!f) return '';
    const p = this.game && this.game.player;
    const parts = [this.tipHead(f.name, '요리', '#ffd08a')];
    const sub = [];
    if (p && p.foods && p.foods[id]) sub.push(`보유 ${p.foods[id]}개`);
    sub.push('3 키 또는 클릭으로 섭취');
    parts.push(`<div class="tip-sub">${sub.join(' · ')}</div>`);
    const rows = [];
    if (f.heal && f.heal.hp) rows.push(this.tipRow('HP 회복', `+${f.heal.hp}`));
    if (f.heal && f.heal.mp) rows.push(this.tipRow('MP 회복', `+${f.heal.mp}`));
    for (const b of (f.buffs || [])) {
      const meta = (typeof BUFF_KIND !== 'undefined' && BUFF_KIND[b.kind]) || { name: b.kind };
      const pct = ['def', 'crit', 'move', 'exp', 'drop'].includes(b.kind);
      const val = pct ? Math.round(Number(b.value) * 100) + '%' : '+' + Math.round(Number(b.value));
      rows.push(this.tipRow(`${meta.name} (${b.time}초)`, val));
    }
    if (rows.length) parts.push(`<div class="tip-stats">${rows.join('')}</div>`);
    const sell = FOOD_SELL[id];
    if (sell) parts.push(`<div class="tip-price">판매 ${fmt(sell)} 메소</div>`);
    if (f.desc) parts.push(`<div class="tip-desc">${escapeHtml(f.desc)}</div>`);
    return parts.join('');
  },

  /** 재료 — 종류·설명·개당 판매가·보유 수 */
  matTipHtml(id) {
    const m = MATERIALS[id];
    if (!m) return '';
    const p = this.game && this.game.player;
    const parts = [this.tipHead(m.name, '재료', '#b6ffc8')];
    const sub = [];
    if (p && p.matCount) sub.push(`보유 ${p.matCount(id)}개`);
    const reserved = (p && typeof Market !== 'undefined') ? Math.min(p.matCount(id), Market.reservedMat(p, id)) : 0;
    if (reserved) sub.push(`의뢰 보호 ${reserved}개`);
    if (sub.length) parts.push(`<div class="tip-sub">${sub.join(' · ')}</div>`);
    if (m.desc) parts.push(`<div class="tip-desc">${escapeHtml(m.desc)}</div>`);
    if (MAT_SELL[id]) parts.push(`<div class="tip-price">개당 판매 ${fmt(MAT_SELL[id])} 메소</div>`);
    return parts.join('');
  },

  potionTipHtml(id) {
    const table = {
      hp: { name: 'HP 포션', desc: 'HP 45 회복', price: 30 },
      mp: { name: 'MP 포션', desc: 'MP 22 회복', price: 25 },
      hp_big: { name: '고급 회복약', desc: 'HP 120 회복', price: 110 }
    };
    const t = table[id];
    if (!t) return '';
    const p = this.game && this.game.player;
    const have = p && p.potions ? (p.potions[id] || 0) : 0;
    return this.tipHead(t.name, '소모품', '#ff9a9a') +
      `<div class="tip-sub">보유 ${have}개 · ${id === 'mp' ? '2' : '1'} 키 또는 클릭</div>` +
      `<div class="tip-stats">${this.tipRow('효과', t.desc)}</div>` +
      `<div class="tip-price">구매 ${fmt(t.price)} 메소</div>`;
  },

  seedTipHtml(id) {
    const s = SEEDS[id];
    if (!s) return '';
    const p = this.game && this.game.player;
    const own = p && p.seeds ? (p.seeds[id] || 0) : 0;
    const mins = Math.floor(s.grow / 60), secs = s.grow % 60;
    return this.tipHead(s.name, '텃밭 씨앗', '#a8e08a') +
      `<div class="tip-sub">보유 ${own}개</div>` +
      `<div class="tip-stats">${this.tipRow('성장 시간', `${mins}분${secs ? ` ${secs}초` : ''}`)}` +
      `${this.tipRow('수확량', `${MATERIALS[s.crop].name} ${s.range[0]}~${s.range[1]}개`)}</div>` +
      `<div class="tip-price">구매 ${fmt(s.price)} 메소</div>` +
      `<div class="tip-desc">유준의 오두막 텃밭에 심습니다. 물을 주면 성장이 1.6배 빨라집니다.</div>`;
  },

  petCosTipHtml(id) {
    const item = PET_COSMETICS[id];
    if (!item) return '';
    const p = this.game && this.game.player;
    const slotNames = { head: '머리', face: '얼굴', neck: '목' };
    const owned = p && p.petCos ? p.petCos.owned.includes(id) : false;
    const equipped = p && p.petCos ? p.petCos.equip[item.slot] === id : false;
    return this.tipHead(item.name, '은동이 꾸미기', '#ffd9a0') +
      `<div class="tip-sub">${slotNames[item.slot]} · ${equipped ? '착용 중' : owned ? '보유 중' : '미보유'}</div>` +
      `<div class="tip-price">구매 ${fmt(item.price)} 메소</div>`;
  },

  dialogSayHtml(cls) {
    const page = this.dialogPage();
    if (!page) return '';
    const extra = page.kind === 'story' ? ' npc-story' : '';
    return `<p class="${cls || 'say'} dlg-say${extra}">${page.text}</p>`;
  },

  dialogHintHtml() {
    if (!this.dialogOpen()) return '';
    const n = this.dialogPages.length;
    const last = this.dialogIdx >= n - 1;
    return `<div class="dlg-foot">` +
      `<span class="dlg-count">${this.dialogIdx + 1} / ${n}</span>` +
      `<span class="dlg-next" data-dlg-next="1">${last ? 'Space/Enter · 닫기' : 'Space/Enter · 다음 ▼'}</span>` +
      `</div>`;
  },

  bindDialogNext(root) {
    if (!root || !root.querySelector) return;
    const btn = root.querySelector('[data-dlg-next]');
    if (btn && btn.addEventListener) btn.addEventListener('click', () => this.dialogNext());
  },

  openNpc(npc) {
    if (this.panel && this.activeNpc === npc) { this.closePanel(); return; }
    /* 4단계 — 확장 맵 현지 NPC는 전용 대화·지역 의뢰 창을 연다 */
    if (typeof RegionStory !== 'undefined' && RegionStory.npc(npc.type)) {
      this.openLocalNpc(npc);
      return;
    }
    this.closePanel();
    this.panel = npc.type === 'shop' ? 'shop' : 'healer';
    this.activeNpc = npc;
    if (npc.type === 'shop') this.shopTab = 'buy';
    this.game.paused = true;
    if (typeof QuestSystem !== 'undefined') QuestSystem.event('talk', npc.id, 1);
    if (typeof Story !== 'undefined') Story.greet(npc.id);
    const storyLine = (typeof Story !== 'undefined') ? Story.npcLine(npc.id) : '';
    const pages = [];
    if (storyLine) pages.push({ kind: 'story', text: `"${storyLine}"` });
    /* 2단계 — 제6장: 마리·덕팔에게서 할아버지의 기억을 하나씩 회수 */
    if (typeof Story !== 'undefined' && Story.ch6Memory) {
      const mem = Story.ch6Memory(npc.id === 'shop' ? 'shop' : 'healer');
      if (mem) pages.push({ kind: 'story', text: `"${mem}"` });
    }
    if (npc.type === 'shop') {
      pages.push({ kind: 'say', text: '"장부는 내가 맡지. 포션은 넉넉히 챙겨 가게."' });
      pages.push({ kind: 'say', text: '"값은 정직하게, 물건은 확실하게. 그게 장사의 도리라네."' });
    } else {
      pages.push({ kind: 'say', text: '"지친 모험가님이시군요. 제 기운을 나눠 드릴게요."' });
      pages.push({ kind: 'say', text: '"HP도 MP도 가득 채워 드릴게요. 여기선 값을 받지 않아요."' });
    }
    this.beginDialog(pages, () => this.renderNpc(npc));
    this.renderNpc(npc);
    if (this.npcEl && this.npcEl.classList) this.npcEl.classList.add('show');
    if (typeof Story !== 'undefined') Story.noteNpcTalk(npc.id);
    Sound.play('select');
  },

  /* ---------------- 4단계 — 현지 NPC (지역 이야기 · 전용 의뢰) ---------------- */
  openLocalNpc(npc) {
    if (this.panel === 'local' && this.activeNpc === npc) { this.closePanel(); return; }
    /* 3단계 — 조율사: 두 번째 대화에서 소절을 주고받는다 (이중주) */
    if (npc.type === 'tuner' && typeof Story !== 'undefined' && Story.canDuet && Story.canDuet()) {
      this.closePanel();
      if (typeof Cutscene !== 'undefined') Cutscene.play('ch10duet', { after: () => Story.progress('duet') });
      else Story.progress('duet');
      return;
    }
    this.closePanel();
    this.panel = 'local';
    this.activeNpc = npc;
    this.game.paused = true;
    /* 처음 온 대화인지 먼저 확인한 뒤, 그에 맞는 대사(처음/반복)를 고른다 */
    const story = RegionStory.npc(npc.type);
    const firstTalk = !RegionStory.seen(npc.type);
    const lines = firstTalk ? story.pages : story.repeat;
    if (typeof QuestSystem !== 'undefined') QuestSystem.event('talk', npc.id, 1);
    RegionStory.noteTalk(npc.type);
    /* 3단계 — 조율사 첫 대화 (제10장 목표) */
    if (npc.type === 'tuner' && typeof Story !== 'undefined') Story.progress('tuner');
    /* 2단계 — 현지 NPC와의 대화로 열리는 인연 사건 */
    if (typeof Story !== 'undefined' && Story.checkBondEvents) Story.checkBondEvents();
    const pages = lines.map(text => ({ kind: 'story', text: `"${text}"` }));
    this.beginDialog(pages, () => this.renderLocal(npc));
    this.renderLocal(npc);
    if (this.npcEl && this.npcEl.classList) this.npcEl.classList.add('show');
    Sound.play('select');
  },

  renderLocal(npc) {
    if (!npc || !this.npcEl) return;
    const story = RegionStory.npc(npc.type);
    if (!story) return;
    const sayHtml = this.dialogSayHtml('say');
    const footHtml = this.dialogHintHtml();
    const portrait = npcPortraitUrl(story.portrait);
    const quest = (typeof QuestSystem !== 'undefined') ? QuestSystem.quest(story.quest) : null;
    let questHtml = '';
    if (quest) {
      const status = QuestSystem.status(quest);
      const active = QuestSystem.state().active.find(a => a.id === quest.id);
      const canClaim = QuestSystem.canClaim(quest);
      const steps = quest.steps.map((step, i) => {
        const done = active && i < active.index;
        const current = active && i === active.index;
        const progress = current ? ` (${active.progress}/${step.need})` : '';
        return `<div class="quest-step${done ? ' done' : current ? ' current' : ''}">${done ? '✓' : current ? '▸' : '○'} ${step.text}${progress}</div>`;
      }).join('');
      const rewards = [];
      if (quest.rewards.meso) rewards.push(`메소 ${fmt(quest.rewards.meso)}`);
      if (quest.rewards.exp) rewards.push(`경험치 ${fmt(quest.rewards.exp)}`);
      for (const id of Object.keys(quest.rewards.mats || {})) rewards.push(`${MATERIALS[id].short} ×${quest.rewards.mats[id]}`);
      for (const id of Object.keys(quest.rewards.items || {})) rewards.push(`${ITEMS[id].name} ×${quest.rewards.items[id]}`);
      let button = '';
      if (canClaim) button = `<button class="quest-action claim" data-claim="${quest.id}">보상 받기</button>`;
      else if (status.id === 'available') button = `<button class="quest-action" data-accept="${quest.id}">의뢰 수락</button>`;
      else if (status.id === 'locked' || status.id === 'full') button = `<button class="quest-action" disabled>${status.id === 'full' ? '의뢰 3개 진행 중' : '선행 조건 필요'}</button>`;
      questHtml = `<article class="quest-card ${status.id} local-quest">
        <div class="quest-card-head"><div><small>${quest.giver} 의뢰${quest.repeatable ? ' · 반복' : ''}</small><h3>${quest.title}</h3></div><b class="quest-status">${canClaim ? '완료 가능' : status.label}</b></div>
        <p>${quest.desc}</p><div class="quest-steps">${steps}</div>
        <div class="quest-reward"><b>보상</b> ${rewards.join(' · ')}</div>${button}
      </article>`;
    }
    const replay = !this.dialogOpen() && RegionStory.seen(npc.type)
      ? '<button class="big-btn local-story-btn" data-story-replay="1">지역 이야기 다시 듣기</button>'
      : '';
    this.npcEl.innerHTML = `
      <div class="win-title local-title">
        <span>${npc.name}</span>
        <button class="win-close" data-close="1">✕</button>
      </div>
      <div class="win-body npc-body local-body">
        <div class="npc-portrait-col">
          <div class="npc-portrait-frame local"><img class="npc-portrait" src="${portrait}" alt="${npc.name} 초상화"></div>
          <span class="npc-nameplate local">${story.role}</span>
        </div>
        <div class="npc-text-col">
          ${sayHtml}
          ${footHtml}
          ${questHtml}
          ${replay}
        </div>
      </div>`;
    const closeBtn = this.npcEl.querySelector('[data-close]');
    if (closeBtn && closeBtn.addEventListener) closeBtn.addEventListener('click', () => this.closePanel());
    this.npcEl.querySelectorAll('[data-accept]').forEach(b => {
      if (b.addEventListener) b.addEventListener('click', () => { QuestSystem.accept(b.dataset.accept); this.renderLocal(npc); });
    });
    this.npcEl.querySelectorAll('[data-claim]').forEach(b => {
      if (b.addEventListener) b.addEventListener('click', () => { QuestSystem.claim(b.dataset.claim); this.renderLocal(npc); });
    });
    const replayBtn = this.npcEl.querySelector('[data-story-replay]');
    if (replayBtn && replayBtn.addEventListener) replayBtn.addEventListener('click', () => {
      const pages = story.pages.map(text => ({ kind: 'story', text: `"${text}"` }));
      this.beginDialog(pages, () => this.renderLocal(npc));
      this.renderLocal(npc);
    });
    this.bindDialogNext(this.npcEl);
  },

  shopBuyHtml(deliverBtn) {
    const p = this.game.player;
    /* 3번 — 텃밭 씨앗 */
    const seedRows = SEED_IDS.map(id => {
      const s = SEEDS[id];
      const own = (p.seeds && p.seeds[id]) || 0;
      return `<div class="shop-item" data-tip="seed:${id}">
        <div class="weapon-shop-icon">${ICON_SVG[s.icon] || ''}</div>
        <div class="si-info"><b>${s.name}</b><span>${s.desc}${own ? ` · 보유 ${own}` : ''}</span></div>
        <div class="si-price">${fmt(s.price)}<em>메소</em></div>
        <button data-buy-seed="${id}" data-n="1"${p.meso < s.price ? ' disabled' : ''}>구매</button>
        <button data-buy-seed="${id}" data-n="3"${p.meso < s.price * 3 ? ' disabled' : ''}>3개</button>
      </div>`;
    }).join('');
    const row = (kind, title, desc, price, icon, qty) => `
      <div class="shop-item"${kind === 'hp' || kind === 'mp' || kind === 'hp_big' ? ` data-tip="potion:${kind}"` : ''}>
        <div class="ic ${icon} big"></div>
        <div class="si-info"><b>${title}</b><span>${desc}</span></div>
        <div class="si-price">${fmt(price)}<em>메소</em></div>
        ${qty.map(n => `<button data-buy="${kind}" data-n="${n}"${p.meso < price * n ? ' disabled' : ''}>${n > 1 ? `${n}개` : '구매'}</button>`).join('')}
      </div>`;
    const weapons = Object.keys(ITEMS).filter(id => ITEMS[id].slot === 'weapon' && ITEMS[id].job && ITEMS[id].price);    const weaponRows = weapons.map(id => {
      const it = ITEMS[id];
      return `<div class="shop-item job-weapon-item" data-tip="item:${id}">
        <div class="weapon-shop-icon">${ICON_SVG[it.icon] || ''}</div>
        <div class="si-info"><b>${it.name}</b><span>공격력 +${it.atk} · ${jobOnlyTag(it.job)}</span></div>
        <div class="si-price">${fmt(it.price)}<em>메소</em></div>
        <button data-buy-item="${id}"${p.meso < it.price ? ' disabled' : ''}>구매</button>
      </div>`;
    }).join('');
    /* 3-1단계 — 장신구 (반지 · 망토) */
    const accRows = SHOP_ACCESSORIES.filter(id => ITEMS[id] && ITEMS[id].price).map(id => {
      const it = ITEMS[id];
      const owned = p.itemCount(id) > 0;
      const opt = optText(it.opt);
      return `<div class="shop-item job-weapon-item" data-tip="item:${id}">
        <div class="weapon-shop-icon">${ICON_SVG[it.icon] || ''}</div>
        <div class="si-info"><b>${it.name}</b><span>${EQUIP_SLOT_LABEL[it.slot]}${opt ? ' · ' + opt : ''}${owned ? ' · 보유 중' : ''}</span></div>
        <div class="si-price">${fmt(it.price)}<em>메소</em></div>
        <button data-buy-item="${id}"${p.meso < it.price ? ' disabled' : ''}>구매</button>
      </div>`;
    }).join('');
    return `<div class="shop-scroll"><div class="shop-list">
      ${row('hp', 'HP 포션', `HP 45 회복 · 보유 ${p.potions.hp}`, 30, 'hp', [1, 5])}
      ${row('mp', 'MP 포션', `MP 22 회복 · 보유 ${p.potions.mp}`, 25, 'mp', [1, 5])}
      ${row('hp_big', '고급 회복약', `HP 120 회복 · 보유 ${p.potions.hp_big}`, 110, 'hp', [1])}
      ${row('secret_scroll', '덕팔의 비법 스크롤', '즉시 180초 공격력 +8', 350, 'scroll', [1])}
      ${row('enh_boost', '강화 보조 주문서', `다음 강화 성공률 +8%p · 보유 ${p.enhBoost}장`, 400, 'enh-boost', [1])}
      <h4 class="shop-section-title">텃밭 씨앗</h4>
      ${seedRows}
      <h4 class="shop-section-title">직업 전용 무기</h4>
      ${weaponRows}
      <h4 class="shop-section-title">장신구 · 반지 &amp; 망토</h4>
      ${accRows}
      </div>${deliverBtn || ''}</div>`;
  },

  shopSellHtml() {
    const p = this.game.player;
    const equipIds = Object.keys(p.inv).filter(id => ITEMS[id] && p.itemCount(id) > 0)
      .sort((a, b) => (ITEMS[b].rare - ITEMS[a].rare) || a.localeCompare(b));
    let equipTotal = 0;
    const equipRows = equipIds.map(id => {
      const it = ITEMS[id];
      const total = p.itemCount(id);
      const can = Market.equipSellable(p, id);
      const unit = Market.equipPrice(p, id);
      const equipped = p.equip[it.slot] === id;
      /* 일괄 판매는 같은 장비를 1개씩 남기므로 표시 금액도 여분만 계산한다 */
      equipTotal += Math.max(0, can - (equipped ? 0 : 1)) * unit;
      const state = equipped ? '착용 중 · 착용 1개 보호' : can ? `판매 가능 ${can}개` : '1개 보유 · 판매 불가';
      return `<div class="shop-sale-row" data-tip="item:${id}">
        <div class="sale-name"><b>${ENHANCE.label(id, p.enhLevel(id))}</b><span>${state} · 보유 ${total}개</span></div>
        <em>${fmt(unit)} 메소/개</em>
        <button data-sell-equip="${id}" data-n="1"${can < 1 ? ' disabled' : ''}>1개</button>
        <button data-sell-equip="${id}" data-n="all"${can < 1 ? ' disabled' : ''}>전부</button>
      </div>`;
    }).join('');

    const matIds = Object.keys(MAT_SELL).filter(id => p.matCount(id) > 0);
    const matRows = matIds.map(id => {
      const total = p.matCount(id);
      const reserved = Math.min(total, Market.reservedMat(p, id));
      const can = Market.matSellable(p, id);
      return `<div class="shop-sale-row" data-tip="mat:${id}">
        <div class="sale-name"><b>${MATERIALS[id].name}</b><span>${reserved ? `의뢰 보호 ${reserved}개 · ` : ''}보유 ${total}개</span></div>
        <em>${MAT_SELL[id]} 메소/개</em>
        <button data-sell-mat="${id}" data-n="1"${can < 1 ? ' disabled' : ''}>1개</button>
        <button data-sell-mat="${id}" data-n="all"${can < 1 ? ' disabled' : ''}>전부</button>
      </div>`;
    }).join('');
    const foodIds = Object.keys(FOOD_SELL).filter(id => p.foodCount(id) > 0);
    const foodRows = foodIds.map(id => {
      const count = Market.foodSellable(p, id);
      return `<div class="shop-sale-row" data-tip="food:${id}">
        <div class="sale-name"><b>${FOODS[id].name}</b><span>보유 ${count}개</span></div>
        <em>${FOOD_SELL[id]} 메소/개</em>
        <button data-sell-food="${id}" data-n="1"${count < 1 ? ' disabled' : ''}>1개</button>
        <button data-sell-food="${id}" data-n="all"${count < 1 ? ' disabled' : ''}>전부</button>
      </div>`;
    }).join('');
    const lootTotal = LOOT_MATS.reduce((sum, id) => sum + Market.matSellable(p, id) * MAT_SELL[id], 0);
    return `<div class="shop-bulk">
      <button data-bulk-sell="equip"${equipTotal ? '' : ' disabled'}>중복 장비 일괄 <em>+${fmt(equipTotal)} 메소</em></button>
      <button data-bulk-sell="loot"${lootTotal ? '' : ' disabled'}>전리품 일괄 <em>+${fmt(lootTotal)} 메소</em></button>
    </div><div class="shop-scroll">
      <section class="shop-sale-group"><h4>여분 장비</h4>${equipRows || '<p class="shop-empty">판매할 장비가 없습니다.</p>'}</section>
      <section class="shop-sale-group"><h4>전리품·재료</h4>${matRows || '<p class="shop-empty">판매할 재료가 없습니다.</p>'}</section>
      <section class="shop-sale-group"><h4>요리</h4>${foodRows || '<p class="shop-empty">판매할 요리가 없습니다.</p>'}</section>
    </div>`;
  },

  shopPetHtml() {
    const p = this.game.player;
    p.petCos = normalizePetCos(p.petCos);
    const slotNames = { head: '머리', face: '얼굴', neck: '목' };
    const cards = Object.keys(PET_COSMETICS).map(id => {
      const item = PET_COSMETICS[id];
      const owned = p.petCos.owned.includes(id);
      const equipped = p.petCos.equip[item.slot] === id;
      const action = owned
        ? `<button data-pet-equip="${id}">${equipped ? '해제' : '착용'}</button>`
        : `<button data-pet-buy="${id}"${p.meso < item.price ? ' disabled' : ''}>구매</button>`;
      return `<article class="pet-cos-card${equipped ? ' equipped' : ''}${owned ? ' owned': ''}" data-tip="petcos:${id}">
        <div class="pet-cos-swatch ${id}">${id === 'maple_scarf' ? '🍁' : id === 'golden_crown' ? '♛' : id === 'adventurer_goggles' ? '◉' : '🌱'}</div>
        <b>${item.name}</b><span>${slotNames[item.slot]} · ${fmt(item.price)} 메소</span>
        <em>${equipped ? '착용 중' : owned ? '보유 중' : '미보유'}</em>${action}
      </article>`;
    }).join('');
    return `<div class="shop-scroll pet-cos-scroll"><div class="pet-cos-grid">${cards}</div></div>`;
  },

  /* NPC 창 본문 — 대사 페이지가 바뀌면 다시 그린다 */
  renderNpc(npc) {
    if (!npc || !this.npcEl) return;
    const isShop = npc.type === 'shop';
    const deliverId = this.deliverFoodId();
    const deliverBtn = deliverId
      ? `<button class="big-btn deliver-btn" data-deliver="1">${FOODS[deliverId].name} 배달하기</button>`
      : '';
    const sayHtml = this.dialogSayHtml('say');
    const footHtml = this.dialogHintHtml();
    const basePortrait = isShop ? 'portrait-deokpal' : 'portrait-mari';
    const mood = (typeof Story !== 'undefined' && Story.npcExpression) ? Story.npcExpression(npc.id) : 'base';
    const portrait = (!mood || mood === 'base') ? basePortrait : basePortrait + '-' + mood;
    const name = isShop ? '상인 덕팔' : '힐러 마리';

    const shopContent = this.shopTab === 'sell'
      ? this.shopSellHtml()
      : this.shopTab === 'pet' ? this.shopPetHtml() : this.shopBuyHtml(deliverBtn);
    const body = isShop
      ? `<div class="shop-tabs">
          <button data-shop-tab="buy"${this.shopTab === 'buy' ? ' class="active"' : ''}>구매</button>
          <button data-shop-tab="sell"${this.shopTab === 'sell' ? ' class="active"' : ''}>판매</button>
          <button data-shop-tab="pet"${this.shopTab === 'pet' ? ' class="active"' : ''}>은동이</button>
        </div>
        ${shopContent}
        <div class="my-meso"><span class="coin"></span> 내 메소 <b class="my-meso-v">${fmt(this.game.player.meso)}</b></div>`
      : `<p class="small">HP와 MP를 가득 회복합니다. (무료)</p>
          <button class="big-btn" data-heal="1">회복 받기</button>
          ${deliverBtn}`;

    this.npcEl.innerHTML = `
      <div class="win-title ${isShop ? 'shop-title' : 'healer-title'}">
        <span>${name}${isShop && this.game.player.bondShop > 0 ? ` · 인연 -${Math.round(this.game.player.bondShop * 100)}%` : ''}</span>
        <button class="win-close" data-close="1">✕</button>
      </div>
      <div class="win-body npc-body">
        <div class="npc-portrait-col">
          <div class="npc-portrait-frame"><img class="npc-portrait" src="${npcPortraitUrl(portrait)}" alt="${name} 초상화"></div>
          <span class="npc-nameplate ${isShop ? 'shop' : 'healer'}">${name}</span>
        </div>
        <div class="npc-text-col">
        ${sayHtml}
        ${footHtml}
        ${body}
        </div>
      </div>`;

    const closeBtn = this.npcEl.querySelector('[data-close]');
    if (closeBtn && closeBtn.addEventListener) closeBtn.addEventListener('click', () => this.closePanel());
    if (isShop) {
      this.npcEl.querySelectorAll('[data-shop-tab]').forEach(b => {
        if (b.addEventListener) b.addEventListener('click', () => {
          this.shopTab = b.dataset.shopTab;
          this.renderNpc(npc);
        });
      });
      const buys = this.npcEl.querySelectorAll('[data-buy]');
      if (buys && buys.forEach) buys.forEach(b => {
        if (b.addEventListener) b.addEventListener('click', () => this.buy(b.dataset.buy, Number(b.dataset.n)));
      });
      this.npcEl.querySelectorAll('[data-buy-item]').forEach(b => {
        if (b.addEventListener) b.addEventListener('click', () => this.buyShopItem(b.dataset.buyItem));
      });
      this.npcEl.querySelectorAll('[data-buy-seed]').forEach(b => {
        if (b.addEventListener) b.addEventListener('click', () => this.buySeed(b.dataset.buySeed, b.dataset.n));
      });
      this.npcEl.querySelectorAll('[data-sell-equip]').forEach(b => {
        if (b.addEventListener) b.addEventListener('click', () => this.sellShop('equip', b.dataset.sellEquip, b.dataset.n));
      });
      this.npcEl.querySelectorAll('[data-sell-mat]').forEach(b => {
        if (b.addEventListener) b.addEventListener('click', () => this.sellShop('mat', b.dataset.sellMat, b.dataset.n));
      });
      this.npcEl.querySelectorAll('[data-sell-food]').forEach(b => {
        if (b.addEventListener) b.addEventListener('click', () => this.sellShop('food', b.dataset.sellFood, b.dataset.n));
      });
      this.npcEl.querySelectorAll('[data-bulk-sell]').forEach(b => {
        if (b.addEventListener) b.addEventListener('click', () => this.bulkSell(b.dataset.bulkSell));
      });
      this.npcEl.querySelectorAll('[data-pet-buy]').forEach(b => {
        if (b.addEventListener) b.addEventListener('click', () => this.buyPetCos(b.dataset.petBuy));
      });
      this.npcEl.querySelectorAll('[data-pet-equip]').forEach(b => {
        if (b.addEventListener) b.addEventListener('click', () => this.togglePetCos(b.dataset.petEquip));
      });
    } else {
      const healBtn = this.npcEl.querySelector('[data-heal]');
      if (healBtn && healBtn.addEventListener) healBtn.addEventListener('click', () => {
        const p = this.game.player;
        p.hp = p.maxHp;
        p.mp = p.maxMp;
        Sound.play('heal');
        this.game.addSparkle(p.x, p.y - 40, '#9effc0', 26);
        this.game.addFloat(p.x, p.y - 80, 'FULL HEAL', '#9effc0', 18);
        this.toast('힐러 마리가 회복시켜 주었습니다', '#b6ffd2');
        this.closePanel();
      });
    }
    const db = this.npcEl.querySelector('[data-deliver]');
    if (db && db.addEventListener) db.addEventListener('click', () => this.deliverFood(npc));
    this.bindDialogNext(this.npcEl);
  },

  buy(kind, n) {
    const p = this.game.player;
    const prices = { hp: 30, mp: 25, hp_big: 110, secret_scroll: 350, enh_boost: 400 };
    if (!Object.prototype.hasOwnProperty.call(prices, kind)) return false;
    n = Math.max(1, Math.floor(Number(n) || 1));
    const price = Math.max(1, Math.round(prices[kind] * (1 - (p.bondShop || 0))));
    const total = price * n;
    if (p.meso < total) {
      this.toast('메소가 부족합니다', '#ffb3b3');
      Sound.play('deny');
      return false;
    }
    p.meso -= total;
    if (kind === 'hp' || kind === 'mp' || kind === 'hp_big') p.potions[kind] += n;
    else if (kind === 'secret_scroll') {
      for (let i = 0; i < n; i++) p.applyBuff({ kind: 'atk', value: 8, time: 180, name: '덕팔의 비법', color: '#ffb45a' });
    } else if (kind === 'enh_boost') p.enhBoost += n;
    Sound.play('buy');
    const labels = { hp: 'HP 포션', mp: 'MP 포션', hp_big: '고급 회복약', secret_scroll: '덕팔의 비법 스크롤', enh_boost: '강화 보조 주문서' };
    this.toast(`${labels[kind]} ${kind === 'secret_scroll' ? '사용' : `${n}개 구매`} (-${fmt(total)} 메소)`, '#ffe6a3');
    this.refresh();
    this.game.saveGame();
    return true;
  },

  buyJobWeapon(id) { return this.buyShopItem(id); },

  /** 상점 아이템 구매 — 직업 전용 무기 + 장신구 */
  buyShopItem(id) {
    const p = this.game.player;
    const it = ITEMS[id];
    if (!it || !it.price) return false;
    if (it.slot === 'weapon' && it.job) {
      /* 직업 무기는 기존과 동일하게 취급 */
    } else if (!['ring', 'cape'].includes(it.slot)) return false;
    if (p.meso < it.price) {
      this.toast('메소가 부족합니다', '#ffb3b3');
      Sound.play('deny');
      return false;
    }
    /* 인연 — 덕팔 단계만큼 상점 할인 */
    const cost = Math.max(1, Math.round(it.price * (1 - (p.bondShop || 0))));
    p.meso -= cost;
    p.addItem(id, 1);
    Sound.play('buy');
    this.toast(`${it.name} 구매 완료 (-${fmt(cost)} 메소) · I 키로 장착`, '#ffe6a3');
    this.game.saveGame();
    this.refresh();
    return true;
  },

  sellShop(kind, id, n) {
    const count = n === 'all' ? Infinity : Math.max(1, Math.floor(Number(n) || 1));
    const earned = kind === 'equip' ? Market.sellEquip(this.game.player, id, count)
      : kind === 'mat' ? Market.sellMat(this.game.player, id, count)
        : kind === 'food' ? Market.sellFood(this.game.player, id, count) : 0;
    if (!earned) {
      this.toast('판매할 수량이 없습니다 (착용 중이거나 의뢰 재료입니다)', '#ffb3b3');
      Sound.play('deny');
      return false;
    }
    Sound.play('buy');
    this.toast(`판매 완료 · +${fmt(earned)} 메소`, '#ffe6a3');
    this.refresh();
    this.game.saveGame();
    return earned;
  },

  bulkSell(kind) {
    const earned = kind === 'equip' ? Market.bulkEquip(this.game.player)
      : kind === 'loot' ? Market.bulkLoot(this.game.player) : 0;
    if (!earned) {
      this.toast('판매할 물건이 없습니다', '#ffb3b3');
      Sound.play('deny');
      return false;
    }
    Sound.play('buy');
    this.toast(`일괄 판매 완료 · +${fmt(earned)} 메소`, '#ffe6a3');
    this.refresh();
    this.game.saveGame();
    return earned;
  },

  buyPetCos(id) {
    const p = this.game.player;
    const item = PET_COSMETICS[id];
    if (!item || !PetCos.buy(p, id)) {
      this.toast(p && p.meso < (item ? item.price : Infinity) ? '메소가 부족합니다' : '이미 보유했거나 구매할 수 없습니다', '#ffb3b3');
      Sound.play('deny');
      return false;
    }
    Sound.play('buy');
    this.toast(`${item.name} 구매 완료`, '#ffe6a3');
    this.refresh();
    this.game.saveGame();
    return true;
  },

  togglePetCos(id) {
    const item = PET_COSMETICS[id];
    const result = PetCos.equip(this.game.player, id);
    if (!result) {
      this.toast('보유한 꾸미기만 착용할 수 있습니다', '#ffb3b3');
      Sound.play('deny');
      return false;
    }
    Sound.play(result === 'equip' ? 'equip' : 'select');
    this.toast(result === 'equip' ? `${item.name} 착용` : `${item.name} 해제`, '#ffe6a3');
    this.refresh();
    this.game.saveGame();
    return result;
  },

  openDeath() {
    this.closePanel();
    this.panel = 'death';
    this.deathEl.classList.add('show');
    Sound.play('die');
  },

  /* ============================================================
     3-1단계 — 세이브 내보내기 / 불러오기 (PC ↔ 모바일 이어하기)
     ============================================================ */
  buildSave() {
    if (!this.saveEl) return;
    this.saveEl.innerHTML = `
      <div class="win-title save-title">
        <span>저장 · 이어하기</span>
        <button class="win-close" data-close="1">✕</button>
      </div>
      <div class="win-body save-body">
        <div class="save-current" id="save-current">LV 1 · 초보자</div>
        <p class="save-lead">PC와 아이폰/안드로이드폰에서 같은 모험을 이어서 하려면 <b>세이브 코드</b>를 복사해 다른 기기에 붙여넣으세요.</p>
        <div class="save-row">
          <button class="big-btn" id="save-export">세이브 내보내기 (코드 복사)</button>
        </div>
        <textarea id="save-code" class="save-code" readonly placeholder="내보내면 여기에 세이브 코드가 나옵니다"></textarea>
        <div class="save-row"><button id="save-copy">코드 복사</button></div>
        <div class="save-divider"></div>
        <label class="save-label" for="save-import">불러올 코드 붙여넣기</label>
        <textarea id="save-import" class="save-code import" placeholder="MAPLE1.... 로 시작하는 코드를 붙여넣으세요"></textarea>
        <div class="save-row">
          <button class="big-btn" id="save-import-btn">세이브 불러오기</button>
        </div>
        <p class="save-msg" id="save-msg"></p>
        <p class="save-warn">불러오면 지금 진행 상황은 사라집니다. 불러오기 전에 확인 창이 한 번 더 뜨고, 확인해야 적용됩니다.</p>
        <div class="save-divider"></div>
        <div class="save-row"><button id="save-reset" class="danger">저장 초기화</button></div>
      </div>`;
    const on = (sel, fn) => {
      const el = this.saveEl.querySelector(sel);
      if (el && el.addEventListener) el.addEventListener('click', fn);
    };
    on('[data-close]', () => this.closePanel());
    on('#save-export', () => this.doSaveExport(true));
    on('#save-copy', () => this.copySaveCode());
    on('#save-import-btn', () => this.doSaveImport());
    on('#save-reset', () => {
      this.game.paused = true;
      const w = document.getElementById('confirmwin');
      if (w) w.classList.add('show');
    });
  },

  openSave() {
    if (this.panel === 'save') { this.closePanel(); return; }
    this.closePanel();
    this.panel = 'save';
    this.game.paused = true;
    this.renderSave();
    if (this.saveEl) this.saveEl.classList.add('show');
    Sound.play('select');
  },

  renderSave() {
    const p = this.game.player;
    if (!p) return;
    const map = MAPS[p.mapId];
    const cur = document.getElementById('save-current');
    if (cur) cur.textContent = `LV ${p.level} · ${p.jobName} · ${map ? map.name : '단풍마을'} · ${fmt(p.meso)} 메소`;
    const code = this.game.exportCode();
    const ta = document.getElementById('save-code');
    if (ta && 'value' in ta) ta.value = code;
    this.setSaveMsg('');
  },

  setSaveMsg(msg, good) {
    const el = document.getElementById('save-msg');
    if (!el) return;
    el.textContent = msg || '';
    el.className = 'save-msg' + (msg ? (good ? ' good' : ' bad') : '');
  },

  /** 내보내기 — 코드를 만들고 (요청 시) 클립보드에 복사 */
  doSaveExport(copy) {
    const code = this.game.exportCode();
    if (!code) {
      this.setSaveMsg('세이브 코드를 만들지 못했습니다', false);
      this.toast('세이브 코드를 만들지 못했습니다', '#ffb3b3');
      Sound.play('deny');
      return '';
    }
    const ta = document.getElementById('save-code');
    if (ta && 'value' in ta) {
      ta.value = code;
      if (ta.focus) ta.focus();
      if (ta.select) ta.select();
    }
    Sound.play('save');
    this.setSaveMsg(`세이브 코드를 만들었습니다 (${fmt(code.length)}자) — 다른 기기에 붙여넣으세요`, true);
    this.toast('세이브 코드를 만들었습니다 — 복사해서 옮겨 주세요', '#ffe9a6');
    if (copy) this.copySaveCode(code);
    return code;
  },

  copySaveCode(code) {
    const ta = document.getElementById('save-code');
    const text = code || (ta && ta.value) || '';
    if (!text) {
      this.setSaveMsg('먼저 세이브를 내보내 주세요', false);
      Sound.play('deny');
      return false;
    }
    const fallback = () => {
      if (ta && ta.select) { try { ta.focus(); ta.select(); } catch (e) { /* ignore */ } }
      let done = false;
      try { if (document.execCommand) done = document.execCommand('copy'); } catch (e) { done = false; }
      this.setSaveMsg(done ? '세이브 코드를 복사했습니다' : '코드가 선택되었습니다 — 길게 눌러 복사해 주세요', true);
      this.toast(done ? '세이브 코드를 복사했습니다' : '코드가 선택되었습니다 — 길게 눌러 복사해 주세요', '#ffe9a6');
    };
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
          this.setSaveMsg('세이브 코드를 복사했습니다', true);
          this.toast('세이브 코드를 복사했습니다', '#ffe9a6');
        }).catch(fallback);
        return true;
      }
    } catch (e) { /* fallback */ }
    fallback();
    return true;
  },

  /** 불러오기 — 검증 후 확인 창을 띄운다 (여기서는 덮어쓰지 않음) */
  doSaveImport() {
    const ta = document.getElementById('save-import');
    const code = (ta && ta.value) || '';
    const res = this.game.decodeCode(code);
    if (!res || !res.ok) {
      const msg = (res && res.error) || '세이브 코드를 읽을 수 없습니다';
      this.setSaveMsg(msg, false);
      this.toast(msg, '#ffb3b3');
      Sound.play('deny');
      return false;
    }
    this.pendingImport = res.data;
    const desc = document.getElementById('import-desc');
    if (desc) desc.textContent = '아래 세이브로 이어서 할까요? 지금 진행 상황을 덮어씁니다.';
    const sum = document.getElementById('import-summary');
    if (sum) sum.innerHTML = `<b>LV ${res.summary.level} · ${res.summary.job}</b><span>${res.summary.map} · ${fmt(res.summary.meso)} 메소</span>`;
    const w = document.getElementById('importwin');
    if (w) w.classList.add('show');
    Sound.play('select');
    return true;
  },

  confirmImport() {
    const w = document.getElementById('importwin');
    if (w) w.classList.remove('show');
    if (!this.pendingImport) return false;
    const data = this.pendingImport;
    this.pendingImport = null;
    Sound.play('load');
    this.setSaveMsg('세이브를 불러옵니다...', true);
    return this.game.applySaveData(data);
  },

  cancelImport() {
    this.pendingImport = null;
    const w = document.getElementById('importwin');
    if (w) w.classList.remove('show');
    this.setSaveMsg('불러오기를 취소했습니다', false);
  },

  closePanel() {
    if (this.panel === 'death') return;
    this.hideTip();
    this.panel = null;
    this.activeNpc = null;
    this.dialogPages = null;
    this.dialogIdx = 0;
    this.dialogRerender = null;
    this.game.paused = false;
    [this.statsEl, this.npcEl, this.craftEl, this.fireEl, this.jobEl, this.dexEl, this.questsEl, this.saveEl, this.multiEl, this.homeEl, this.bondEl].forEach(el => el && el.classList.remove('show'));
  },

  /* ---------------- 토스트 ---------------- */
  toast(msg, color) {
    this.toasts.push({ msg, color: color || '#ffffff', life: 2.4, max: 2.4 });
    if (this.toasts.length > 4) this.toasts.shift();
  },

  drawToasts(ctx) {
    let i = 0;
    for (const t of this.toasts) {
      const k = 1 - t.life / t.max;
      const a = t.life > 0.5 ? Math.min(1, k * 6) : t.life / 0.5;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `bold 14px ${FONT}`;
      ctx.textAlign = 'center';
      const w = ctx.measureText(t.msg).width + 28;
      const y = 128 + i * 30 - k * 6;
      ctx.fillStyle = 'rgba(18,24,34,0.82)';
      ctx.fillRect(GAME_W / 2 - w / 2, y - 15, w, 24);
      ctx.fillStyle = t.color;
      ctx.fillText(t.msg, GAME_W / 2, y + 3);
      ctx.restore();
      i++;
    }
  },

  /* ---------------- HUD ---------------- */
  bar(ctx, x, y, w, h, ratio, c1, c2, label, value) {
    ctx.fillStyle = '#150f0a';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#0b0806';
    ctx.fillRect(x, y, w, h);
    const fw = Math.max(0, Math.round(w * clamp(ratio, 0, 1)));
    if (fw > 0) {
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, c2);
      g.addColorStop(0.45, c1);
      g.addColorStop(1, c1);
      ctx.fillStyle = g;
      ctx.fillRect(x, y, fw, h);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(x, y + 1, fw, Math.max(1, h * 0.28));
    }
    ctx.strokeStyle = 'rgba(230,196,130,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    if (label) {
      ctx.save();
      ctx.font = `bold 10px ${NUM_FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillText(label, x + 6, y + h / 2 + 1);
      ctx.fillStyle = '#fff6e6';
      ctx.fillText(label, x + 5, y + h / 2);
      if (value) {
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillText(value, x + w - 4, y + h / 2 + 1);
        ctx.fillStyle = '#fff6e6';
        ctx.fillText(value, x + w - 5, y + h / 2);
      }
      ctx.restore();
    }
  },

  potionIcon(ctx, x, y, s, kind) {
    const c = kind === 'hp' ? '#ff5c6e' : '#5ca8ff';
    const c2 = kind === 'hp' ? '#b32438' : '#2456a8';
    pxRect(ctx, x + 4 * s, y + 1 * s, 4 * s, 2 * s, '#cfd8e2');
    pxRect(ctx, x + 5 * s, y - 1 * s, 2 * s, 2 * s, '#8a94a3');
    pxRect(ctx, x + 3 * s, y + 3 * s, 6 * s, 9 * s, c2);
    pxRect(ctx, x + 4 * s, y + 4 * s, 4 * s, 7 * s, c);
    pxRect(ctx, x + 5 * s, y + 5 * s, 2 * s, 2 * s, 'rgba(255,255,255,0.75)');
  },

  drawHUD(ctx, g) {
    const p = g.player;
    this.rects = [];
    const y0 = HUD_Y;

    const bg = ctx.createLinearGradient(0, y0, 0, GAME_H);
    bg.addColorStop(0, '#3a2a1b');
    bg.addColorStop(0.15, '#2a1d12');
    bg.addColorStop(1, '#160f09');
    ctx.fillStyle = bg;
    ctx.fillRect(0, y0, GAME_W, HUD_H);
    ctx.fillStyle = '#0d0906';
    ctx.fillRect(0, y0, GAME_W, 3);
    ctx.fillStyle = 'rgba(232,192,116,0.85)';
    ctx.fillRect(0, y0, GAME_W, 2);
    ctx.fillStyle = 'rgba(255,232,170,0.18)';
    ctx.fillRect(0, y0 + 3, GAME_W, 1);

    // LV 배지
    const bx = 39, by = y0 + 33;
    const bg2 = ctx.createRadialGradient(bx - 6, by - 8, 3, bx, by, 27);
    bg2.addColorStop(0, '#ffe9a6');
    bg2.addColorStop(0.6, '#e2b45a');
    bg2.addColorStop(1, '#9c6c1e');
    ctx.fillStyle = bg2;
    ctx.beginPath(); ctx.arc(bx, by, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5b3c12'; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(bx, by, 21, 0, Math.PI * 2); ctx.stroke();
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#6b4a15'; ctx.font = `bold 9px ${NUM_FONT}`;
    ctx.fillText('LV', bx, by - 11);
    ctx.fillStyle = '#3b2506'; ctx.font = `bold 20px ${NUM_FONT}`;
    ctx.fillText(String(p.level), bx, by + 5);
    ctx.restore();

    // 이름 / 직업
    ctx.save();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff4dd';
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText('유준', 74, y0 + 24);
    ctx.fillStyle = '#d8b87c';
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = p.jobColor;
    ctx.fillText(p.jobName + (p.job ? '' : `  ·  Lv.${JOB_LEVEL} 전직 가능`), 74, y0 + 40);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.font = `10px ${FONT}`;
    ctx.fillText(p.jobTag, 74, y0 + 55);
    ctx.restore();

    // HP / MP / EXP
    this.bar(ctx, 150, y0 + 9, 198, 14, p.hp / p.maxHp, '#c8322c', '#ff6f5e',
      'HP', `${Math.round(p.hp)}/${p.maxHp}`);
    this.bar(ctx, 150, y0 + 27, 198, 13, p.mp / p.maxMp, '#2b62c4', '#62a8ff',
      'MP', `${Math.round(p.mp)}/${p.maxMp}`);
    const expRatio = p.exp / p.expNeed;
    this.bar(ctx, 150, y0 + 44, 198, 10, expRatio, '#c99a16', '#ffe066',
      'EXP', `${Math.round(expRatio * 100)}%`);

    // 퀵슬롯 (1/2/3 · Q 은동이 · E 기타 선율 · R/T/Y 직업 스킬 · U 궁극기)
    const CW = 36;
    const slot = (sx, kind, key, count, cd) => {
      ctx.fillStyle = '#0f0a06';
      ctx.fillRect(sx, y0 + 10, CW, CW);
      ctx.strokeStyle = g.quickslotHover === key ? '#ffe08a' : 'rgba(226,180,90,0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx + 1, y0 + 11, CW - 2, CW - 2);
      ctx.save();
      ctx.globalAlpha = (cd && cd.locked) ? 0.32 : (count === '' ? 1 : (count > 0 ? 1 : 0.3));
      if (kind === 'food') this.foodIcon(ctx, sx + 7, y0 + 17, 1.25);
      else if (kind === 'bark') this.pawIcon(ctx, sx + 10, y0 + 16, 1.35);
      else if (kind === 'melody') this.guitarIcon(ctx, sx + 7, y0 + 14, 1.4);
      else if (kind === 'js') this.skillIcon(ctx, sx + CW / 2, y0 + 30, 0.98, cd && cd.skill ? cd.skill : 'charge');
      else this.potionIcon(ctx, sx + 6, y0 + 15, 1.35, kind);
      ctx.restore();
      ctx.fillStyle = kind === 'melody' ? '#8fd8ff' : kind === 'bark' ? '#ffd9a0' : (kind === 'js' && cd && cd.color) ? cd.color : '#e2b45a';
      ctx.font = `bold 10px ${NUM_FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(key, sx + 4, y0 + 19);
      if (count !== '') {
        ctx.fillStyle = '#fff4dd';
        ctx.font = `bold 11px ${NUM_FONT}`;
        ctx.textAlign = 'right';
        ctx.fillText(String(count), sx + CW - 3, y0 + 47);
      }
      if (cd && cd.left > 0) {
        const r = clamp(cd.left / cd.max, 0, 1);
        ctx.fillStyle = 'rgba(6,10,16,0.66)';
        ctx.fillRect(sx + 2, y0 + 12, CW - 4, Math.round((CW - 4) * r));
        ctx.fillStyle = '#ffe9a6';
        ctx.font = `bold 11px ${NUM_FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(cd.left.toFixed(1), sx + CW / 2, y0 + 35);
      }
      this.rects.push({ x: sx, y: y0 + 10, w: CW, h: CW, action: kind === 'food' ? 'food' : (kind === 'bark' || kind === 'melody') ? kind : (kind === 'js' ? (cd && cd.action ? cd.action : 'js') : 'potion:' + kind) });
    };
    const foodTotal = Object.keys(p.foods).reduce((n, id) => n + (p.foods[id] || 0), 0);
    const X0 = 344, GAP = 36;
    slot(X0, 'hp', '1', p.potions.hp);
    slot(X0 + GAP, 'mp', '2', p.potions.mp);
    slot(X0 + GAP * 2, 'food', '3', foodTotal);
    slot(X0 + GAP * 3, 'bark', 'Q', '', g.pet ? { left: g.pet.barkCd, max: 6.5 } : null);
    slot(X0 + GAP * 4, 'melody', 'E', '', { left: g.melodyCd || 0, max: g.melodyCdMax || 9 });
    /* 5단계 · 3-1단계: 직업 스킬 슬롯 (R · T · Y) · 3차 궁극기 (U) */
    const jobSkills = p.skillList;
    const lockedSkill = { name: '전직 필요', mp: 0, id: 'charge', cd: 1 };
    const sk0 = jobSkills[0] || lockedSkill;
    const sk1 = jobSkills[1] || lockedSkill;
    const sk2 = jobSkills[2] || null;
    const ult = p.ultimateSkill;
    slot(X0 + GAP * 5, 'js', 'R', '', { left: p.jsCd[0], max: sk0.cd || 1, skill: sk0.id || 'charge', color: p.jobColor, action: 'js1', locked: !jobSkills.length });
    slot(X0 + GAP * 6, 'js', 'T', '', { left: p.jsCd[1], max: sk1.cd || 1, skill: sk1.id || 'whirl', color: p.jobColor, action: 'js2', locked: !jobSkills.length });
    slot(X0 + GAP * 7, 'js', 'Y', '', { left: p.jsCd[2], max: (sk2 && sk2.cd) || 1, skill: (sk2 && sk2.id) || 'judgment', color: sk2 ? (sk2.color || p.jobColor) : '#6b6b6b', action: 'js3', locked: !sk2 });
    slot(X0 + GAP * 8, 'js', 'U', '', { left: p.jsCd[3], max: (ult && ult.cd) || 1, skill: (ult && ult.id) || 'sanctuary', color: ult ? (ult.color || p.jobColor) : '#6b6b6b', action: 'js4', locked: !ult, ult: !!ult });

    /* v40 — 회피 대시 게이지 (D · ←← / →→) — 슬롯 아래 빈 줄에 작게 */
    this.drawDodgeGauge(ctx, g, X0, y0 + 49, 108);

    // 메소
    ctx.save();
    const cx = 676, cy = y0 + 22;
    ctx.fillStyle = '#f7d34a';
    ctx.beginPath(); ctx.arc(cx, cy, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a6a12'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff0a8'; ctx.fillRect(cx - 2, cy - 4, 2, 8);
    ctx.fillStyle = '#c99a17'; ctx.fillRect(cx + 1, cy - 3, 2, 6);
    ctx.fillStyle = '#ffe9a6';
    ctx.font = `bold 12px ${NUM_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(fmt(p.meso), cx + 13, cy + 4);
    ctx.restore();

    // 능력치 요약 (좁은 자리 — 메소 아래 두 줄)
    ctx.save();
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,240,214,0.9)';
    ctx.font = `bold 10px ${FONT}`;
    ctx.fillText(`공격력 ${Math.round(p.atk)} · 치명 ${Math.round(p.critChance * 100)}%`, 670, y0 + 42);
    /* v14 — AP 대신 내실 성장 안내 (모닥불 업그레이드가 가능하면 먼저 알려 준다) */
    const nextTown = (typeof Town !== 'undefined') ? Town.next(p) : null;
    if (nextTown && Number(p.meso) >= nextTown.cost) {
      const pulse = 0.65 + 0.35 * Math.sin(g.time * 6);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#ffd84a';
      ctx.font = `bold 10px ${FONT}`;
      ctx.fillText(`모닥불 업그레이드 가능 · ↑ 모닥불`, 670, y0 + 56);
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = 'rgba(255,240,214,0.45)';
      ctx.font = `10px ${FONT}`;
      const stageName = p.job3Data ? p.job3Data.name : (p.job2Data ? p.job2Data.name : '');
      ctx.fillText(stageName ? `${stageName} · I 내실 스탯` : 'I 내실 스탯 · J 전직', 670, y0 + 56);
    }
    ctx.restore();

    // 버튼 (제작 / 도감 / 저장·이어하기 / 효과음 / BGM)
    /* 3번 — 집 버튼을 넣기 위해 6개를 28px로 줄였다 (780..958) */
    this.iconButton(ctx, 780, y0 + 16, 28, 28, 'craft', g);
    this.iconButton(ctx, 810, y0 + 16, 28, 28, 'home', g);
    this.iconButton(ctx, 840, y0 + 16, 28, 28, 'dex', g);
    this.iconButton(ctx, 870, y0 + 16, 28, 28, 'save', g);
    this.iconButton(ctx, 900, y0 + 16, 28, 28, 'mute', g);
    this.iconButton(ctx, 930, y0 + 16, 28, 28, 'bgm', g);

    // 3-2단계: 협동 멀티플레이 버튼 (HUD 바로 위 오른쪽)
    this.coopButton(ctx, g);

    // 마우스 오버 툴팁
    if (this.mouse) {
      const labels = { mute: Sound.muted ? '효과음 켜기' : '효과음 끄기', bgm: BGM.muted ? 'BGM 켜기' : 'BGM 끄기', save: '저장 · 이어하기 (내보내기/불러오기)', reset: '저장 초기화', craft: '제작대 · 요리솥 (K)', dex: '수집 도감 (B)', job: '전직 · 직업 변경 (J)', home: '내 집 — 가구 · 텃밭 · 트로피 (H)', food: '요리 섭취 (3)', 'potion:hp': 'HP 포션 (1)', 'potion:mp': 'MP 포션 (2)', bark: '은동이 멍! (Q)', melody: '기타 선율 (E)', dodge: '회피 대시 (D · ←← / →→) — 0.3초 무적',
        js1: p.skillList[0] ? `${p.skillList[0].name} (R)` : '직업 스킬 (R) · 전직 필요',
        js2: p.skillList[1] ? `${p.skillList[1].name} (T)` : '직업 스킬 (T) · 전직 필요',
        js3: p.skillList[2] ? `${p.skillList[2].name} (Y)` : `2차 전직 스킬 (Y) · Lv.${JOB2_LEVEL}`,
        js4: p.ultimateSkill ? `${p.ultimateSkill.name} (U)` : `3차 궁극기 (U) · Lv.${typeof JOB3_LEVEL !== 'undefined' ? JOB3_LEVEL : 25}`,
        multi: '협동 멀티플레이 (M) — 친구와 같은 맵에서 함께' };
      for (const r of this.rects) {
        if (this.mouse.x >= r.x && this.mouse.x <= r.x + r.w && this.mouse.y >= r.y && this.mouse.y <= r.y + r.h) {
          const label = labels[r.action];
          if (!label) continue;
          ctx.save();
          ctx.font = `bold 11px ${FONT}`;
          ctx.textAlign = 'center';
          const tw = ctx.measureText(label).width + 16;
          const tx = clamp(r.x + r.w / 2, tw / 2 + 6, GAME_W - tw / 2 - 6);
          ctx.fillStyle = 'rgba(18,14,8,0.94)';
          ctx.fillRect(tx - tw / 2, y0 - 24, tw, 19);
          ctx.strokeStyle = 'rgba(226,180,90,0.7)';
          ctx.lineWidth = 1;
          ctx.strokeRect(tx - tw / 2 + 0.5, y0 - 23.5, tw - 1, 18);
          ctx.fillStyle = '#ffe9b8';
          ctx.fillText(label, tx, y0 - 10);
          ctx.restore();
        }
      }
    }

    // (조작 안내는 첫 14초 오버레이에서 표시)

    /* v40 — 연속 콤보 배지 */
    this.drawCombo(ctx, g);
  },

  /* ============================================================
     v40 — 회피 대시 게이지 · 연속 콤보 배지
     ============================================================ */
  drawDodgeGauge(ctx, g, x, y, w) {
    const p = g.player;
    if (!p) return;
    const cdMax = (typeof DODGE_CD !== 'undefined') ? DODGE_CD : 1.4;
    const left = Math.max(0, p.dodgeCd || 0);
    const ready = left <= 0;
    const h = 14;
    ctx.save();
    ctx.fillStyle = 'rgba(8,14,20,0.72)';
    ctx.fillRect(x, y, w, h);
    /* 남은 쿨타임이 차오르는 게이지 */
    const k = ready ? 1 : clamp(1 - left / cdMax, 0, 1);
    const grad = 'rgba(120,214,255,' + (ready ? 0.5 : 0.34) + ')';
    ctx.fillStyle = grad;
    ctx.fillRect(x + 1, y + 1, (w - 2) * k, h - 2);
    ctx.strokeStyle = ready ? 'rgba(190,240,255,0.9)' : 'rgba(120,170,200,0.5)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x + 0.6, y + 0.6, w - 1.2, h - 1.2);
    ctx.font = `bold 10px ${NUM_FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ready ? '#e8fbff' : 'rgba(226,240,250,0.62)';
    ctx.fillText('D 회피', x + 5, y + h / 2 + 0.5);
    ctx.textAlign = 'right';
    ctx.fillStyle = ready ? '#bff2ff' : 'rgba(200,226,240,0.7)';
    ctx.fillText(ready ? '준비' : left.toFixed(1), x + w - 5, y + h / 2 + 0.5);
    ctx.restore();
    this.rects.push({ x, y, w, h, action: 'dodge' });
  },

  /** 화면 오른쪽 위 — 올라가는 숫자와 단계별 색 · 10/25/50 강조 */
  drawCombo(ctx, g) {
    const p = g.player;
    if (!p || p.comboCount < 2) return;
    const holdMax = (typeof COMBO_HOLD !== 'undefined') ? COMBO_HOLD : 3.5;
    const tier = p.comboTier || 0;
    const col = tier >= 3 ? '#ffd84a' : tier === 2 ? '#ffe9a6' : tier === 1 ? '#cfeaff' : '#e8f4ff';
    const flash = Math.max(0, g.comboFlashT || 0);
    const pulse = 1 + (p.comboPulse || 0) * 1.4 + (flash > 0 ? 0.35 * Math.sin((1 - flash / 0.7) * Math.PI) : 0);
    const x = GAME_W - 26;
    const y = 158;   // 미니맵(8~108) 아래 — 보스 바·스토리 추적기와 겹치지 않게
    ctx.save();
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    /* 은은한 받침 */
    const bgA = 0.30 + flash * 0.4;
    const gw = 168, gh = 66;
    ctx.globalAlpha = Math.min(1, bgA + 0.2);
    const gr = ctx.createLinearGradient(x - gw, y - 46, x, y + 14);
    gr.addColorStop(0, 'rgba(10,16,24,0)');
    gr.addColorStop(1, tier >= 2 ? 'rgba(64,44,10,0.72)' : 'rgba(14,24,34,0.72)');
    ctx.fillStyle = gr;
    ctx.fillRect(x - gw, y - 46, gw, gh);
    ctx.globalAlpha = 1;
    /* COMBO 라벨 */
    ctx.font = `bold 11px ${NUM_FONT}`;
    ctx.fillStyle = 'rgba(226,240,250,0.7)';
    ctx.fillText('COMBO', x - 4, y - 30);
    /* 콤보 숫자 */
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pulse, pulse);
    ctx.textAlign = 'right';
    ctx.font = `bold 40px ${NUM_FONT}`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(8,12,18,0.85)';
    ctx.strokeText(String(p.comboCount), 0, 0);
    ctx.fillStyle = col;
    ctx.fillText(String(p.comboCount), 0, 0);
    ctx.restore();
    /* 유지 시간 게이지 */
    const bw = 118;
    const bx = x - bw;
    ctx.fillStyle = 'rgba(8,12,18,0.6)';
    ctx.fillRect(bx, y + 8, bw, 4);
    ctx.fillStyle = col;
    ctx.fillRect(bx, y + 8, bw * clamp((p.comboHold || 0) / holdMax, 0, 1), 4);
    /* 단계 안내 */
    if (tier > 0) {
      const bonus = tier >= 3 ? '피해 +15% · 드롭 +20%' : tier === 2 ? '피해 +10% · 드롭 +10%' : '피해 +5%';
      ctx.font = `bold 10px ${NUM_FONT}`;
      ctx.textAlign = 'right';
      ctx.fillStyle = col;
      ctx.fillText(bonus, x, y + 26);
    }
    /* 10/25/50 강조 */
    if (flash > 0) {
      const k = 1 - flash / 0.7;
      const label = g.comboFlashN >= 50 ? 'FEVER!' : g.comboFlashN >= 25 ? 'GREAT!' : 'NICE!';
      ctx.globalAlpha = Math.max(0, 1 - k);
      ctx.textAlign = 'right';
      ctx.font = `bold ${20 + Math.round(6 * Math.sin(k * Math.PI))}px ${NUM_FONT}`;
      ctx.strokeStyle = 'rgba(8,12,18,0.85)';
      ctx.lineWidth = 4;
      ctx.strokeText(label, x, y - 40 - k * 12);
      ctx.fillStyle = col;
      ctx.fillText(label, x, y - 40 - k * 12);
    }
    ctx.restore();
  },

  /* ---------------- 3-2단계: 협동 멀티플레이 버튼 ---------------- */
  coopButton(ctx, g) {
    const x = 718, y = HUD_Y - 32, w = 226, h = 26;
    const net = (typeof Net !== 'undefined') ? Net : null;
    const on = !!(net && net.active);
    const live = !!(net && net.status === 'online');
    const hover = !!(this.mouse && this.mouse.x >= x && this.mouse.x <= x + w &&
      this.mouse.y >= y && this.mouse.y <= y + h);
    ctx.save();
    const grad = ctx.createLinearGradient(0, y, 0, y + h);
    if (on) { grad.addColorStop(0, 'rgba(58,118,86,0.94)'); grad.addColorStop(1, 'rgba(22,54,40,0.96)'); }
    else { grad.addColorStop(0, 'rgba(50,66,88,0.92)'); grad.addColorStop(1, 'rgba(20,28,42,0.94)'); }
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = hover ? '#ffe08a' : (on ? 'rgba(140,240,190,0.78)' : 'rgba(226,180,90,0.6)');
    ctx.lineWidth = on ? 2 : 1.5;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

    /* 두 사람 아이콘 */
    const ix = x + 14, iy = y + 9;
    ctx.fillStyle = on ? '#c8ffdf' : '#ffe0a6';
    ctx.beginPath(); ctx.arc(ix, iy + 2, 3.1, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(ix + 7, iy + 4, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(ix - 3.6, iy + 6, 7.2, 6);
    ctx.fillRect(ix + 4, iy + 7, 5.4, 5);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    if (on) {
      const code = net.code || '';
      ctx.font = `bold 11px ${NUM_FONT}`;
      ctx.fillStyle = live ? '#eafff2' : '#ffe0a6';
      const state = live ? `${net.members.size}/${net.max}명` : (net.status === 'retrying' ? '재연결 중' : '연결 중');
      ctx.fillText(`방 ${code}  ·  ${state}`, x + 30, y + h / 2 + 1);
      ctx.textAlign = 'right';
      ctx.font = `bold 10px ${FONT}`;
      ctx.fillStyle = 'rgba(214,255,232,0.75)';
      ctx.fillText('Enter 채팅 · M 창', x + w - 8, y + h / 2 + 1);
    } else {
      ctx.font = `bold 11px ${FONT}`;
      ctx.fillStyle = '#ffe9b8';
      ctx.fillText('협동 모드', x + 30, y + h / 2 + 1);
      ctx.textAlign = 'right';
      ctx.font = `10px ${FONT}`;
      ctx.fillStyle = 'rgba(255,233,184,0.72)';
      ctx.fillText('친구와 함께 사냥 · M', x + w - 8, y + h / 2 + 1);
    }
    ctx.restore();
    this.rects.push({ x, y, w, h, action: 'multi' });
  },

  /* ---------------- 3-2단계: 협동 방 창 ---------------- */
  buildMulti() {
    if (!this.multiEl) return;
    this.multiEl.innerHTML = `
      <div class="win-title multi-title">
        <span>🤝 협동 멀티플레이</span>
        <button class="win-close" data-close="1">✕</button>
      </div>
      <div class="win-body multi-body">
        <div id="multi-main"></div>
        <p class="multi-msg" id="multi-msg"></p>
      </div>`;
    if (this.multiEl.addEventListener) {
      this.multiEl.addEventListener('click', (e) => {
        const t = e.target;
        if (!t || !t.dataset) return;
        if (t.dataset.close) { this.closePanel(); return; }
        if (t.dataset.act) this.multiAction(t.dataset.act, t);
      });
    }
    this.renderMulti();
  },

  openMulti() {
    if (this.panel === 'multi') { this.closePanel(); return; }
    this.closePanel();
    this.panel = 'multi';
    this.game.paused = true;
    this.renderMulti();
    if (this.multiEl) this.multiEl.classList.add('show');
    Sound.play('select');
  },

  refreshMulti() {
    if (this.panel === 'multi') this.renderMulti();
  },

  renderMulti() {
    const main = document.getElementById('multi-main');
    if (!main) return;
    const net = (typeof Net !== 'undefined') ? Net : null;
    const msgEl = document.getElementById('multi-msg');
    if (msgEl && net) {
      msgEl.textContent = net.message || '';
      msgEl.className = 'multi-msg' + (net.message ? (net.messageGood ? ' good' : ' bad') : '');
    }
    if (!net) {
      main.innerHTML = '<p class="multi-lead">멀티플레이를 불러오지 못했습니다.</p>';
      return;
    }
    const p = this.game && this.game.player;

    if (!net.active) {
      main.innerHTML = `
        <p class="multi-lead">같은 방 코드로 들어온 친구와 <b>같은 맵</b>에서 함께 사냥하고 보스를 잡습니다.<br>
        최대 ${net.max}명 · 방 코드는 영문·숫자 5자리입니다.</p>
        <div class="multi-name-row">
          <label class="multi-name-label">닉네임</label>
          <input id="multi-name" class="multi-input name" maxlength="12" value="${escapeHtml(net.name)}" autocomplete="off" spellcheck="false">
        </div>
        <button class="multi-big" data-act="create">방 만들기</button>
        <div class="multi-or"><span>또는</span></div>
        <div class="multi-join-row">
          <input id="multi-code" class="multi-input" maxlength="8" placeholder="방 코드 (예: A7K2M)" autocomplete="off" spellcheck="false">
          <button class="multi-btn" data-act="join">참가</button>
        </div>
        <p class="multi-hint">초대 링크(?room=코드)를 그대로 열면 바로 들어갑니다.<br>
        방에 들어가도 세이브·스토리 진행은 각자 것입니다.</p>`;
      const inp = document.getElementById('multi-code');
      if (inp && inp.addEventListener) {
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.code === 'Enter') { e.preventDefault(); this.multiAction('join'); }
        });
      }
      return;
    }

    const isHost = net.hostId && net.hostId === net.selfId;
    const rows = [];
    const me = net.members.get(net.selfId);
    if (me) {
      const mapName = (typeof MAPS !== 'undefined' && MAPS[p ? p.mapId : 'town']) ? MAPS[p.mapId].name : '';
      rows.push(`<div class="multi-mem me"><b>${escapeHtml(net.name || me.name)}</b><span>LV ${p ? p.level : 1} ${escapeHtml(p ? p.jobName : '초보자')} · ${mapName}${isHost ? ' · 방장' : ''}</span></div>`);
    }
    for (const [id, mem] of net.members) {
      if (id === net.selfId) continue;
      const rp = net.remotes.get(id);
      const mapName = (typeof MAPS !== 'undefined' && MAPS[rp ? rp.mapId : mem.map]) ? MAPS[rp ? rp.mapId : mem.map].name : '';
      const jobName = rp ? rp.jobName : (mem.job2 && typeof JOBS2 !== 'undefined' && JOBS2[mem.job2] ? JOBS2[mem.job2].name : (mem.job && typeof JOBS !== 'undefined' && JOBS[mem.job] ? JOBS[mem.job].name : '초보자'));
      const here = rp && p && rp.mapId === p.mapId;
      rows.push(`<div class="multi-mem"><b>${escapeHtml(mem.name)}</b><span>LV ${rp ? rp.level : mem.lv} ${escapeHtml(jobName)} · ${mapName}${here ? ' · 같은 맵' : ''}</span></div>`);
    }
    if (!rows.length) rows.push('<div class="multi-mem empty">친구를 기다리는 중...</div>');

    const emojis = NET_EMOJIS.map(e => `<button class="multi-emoji" data-act="emoji" data-emoji="${e}">${e}</button>`).join('');
    main.innerHTML = `
      <div class="multi-room">
        <div class="multi-room-label">방 코드</div>
        <div class="multi-code-big">${escapeHtml(net.code)}</div>
        <div class="multi-room-sub">${net.status === 'online'
          ? `${net.members.size} / ${net.max}명 · ${isHost ? '내가 방장' : '친구가 방장'}`
          : (net.status === 'retrying' ? '다시 연결하는 중...' : '연결하는 중...')}</div>
      </div>
      <div class="multi-row">
        <button class="multi-btn" data-act="copy">초대 링크 복사</button>
        <button class="multi-btn" data-act="codecopy">코드 복사</button>
      </div>
      <div class="multi-members">${rows.join('')}</div>
      <div class="multi-emoji-row">${emojis}</div>
      <p class="multi-hint">Enter = 채팅 · 친구와 <b>같은 맵</b>에 있으면 서로 보이고 함께 사냥합니다.<br>
      보스의 HP·패턴은 그 맵을 맡은 사람 기준으로 모두에게 동기화됩니다.</p>
      <button class="multi-leave" data-act="leave">방 나가기</button>`;
  },

  multiAction(act, el) {
    const net = (typeof Net !== 'undefined') ? Net : null;
    if (!net || !act) return false;
    /* 방에 들어가기 전에 닉네임을 읽어 둔다 */
    if (act === 'create' || act === 'join') {
      const nick = document.getElementById('multi-name');
      if (nick && 'value' in nick) net.setName(nick.value);
    }
    if (act === 'create') {
      if (!net.createRoom()) this.renderMulti();
      return true;
    }
    if (act === 'join') {
      const inp = document.getElementById('multi-code');
      const value = inp && 'value' in inp ? inp.value : '';
      if (!net.joinRoom(value)) { this.renderMulti(); return false; }
      return true;
    }
    if (act === 'copy') { net.copyInvite(); this.renderMulti(); return true; }
    if (act === 'codecopy') {
      const ok = net.copyText(net.code);
      net.setMessage(ok ? '방 코드를 복사했습니다' : '방 코드: ' + net.code, ok);
      return true;
    }
    if (act === 'leave') {
      net.leave();
      this.renderMulti();
      return true;
    }
    if (act === 'emoji') {
      net.sendEmoji(el && el.dataset ? el.dataset.emoji : '');
      return true;
    }
    return false;
  },

  /* 직업 스킬 아이콘 (HUD 슬롯) */
  skillIcon(ctx, cx, cy, s, id) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    if (id === 'charge') {
      // 돌진 — 앞으로 나아가는 화살촉과 속도선
      ctx.fillStyle = '#ffd9a0';
      ctx.beginPath();
      ctx.moveTo(7, 0); ctx.lineTo(-3, -7); ctx.lineTo(-3, 7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,150,90,0.85)';
      for (let i = 0; i < 3; i++) ctx.fillRect(-13, -6 + i * 5, 8, 2.4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4, -1.6, 4, 3.2);
    } else if (id === 'whirl') {
      // 회전베기 — 소용돌이
      ctx.strokeStyle = '#ffcf6a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0.4, Math.PI * 1.7);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,240,190,0.8)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 5, Math.PI * 0.9, Math.PI * 2.4);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(6.4, -6, 3.2, 3.2);
    } else if (id === 'rapid') {
      // 속사 — 나란한 화살 3발
      for (let i = 0; i < 3; i++) {
        const y = -6 + i * 6;
        ctx.strokeStyle = i === 1 ? '#ffe06a' : '#cfe8d8';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-9, y); ctx.lineTo(5, y); ctx.stroke();
        ctx.fillStyle = i === 1 ? '#ffe06a' : '#cfe8d8';
        ctx.beginPath(); ctx.moveTo(9, y); ctx.lineTo(5, y - 2.6); ctx.lineTo(5, y + 2.6); ctx.closePath(); ctx.fill();
      }
    } else if (id === 'pierce') {
      // 관통 화살 — 긴 화살 + 관통 표시
      ctx.strokeStyle = '#ffe06a';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(7, 0); ctx.stroke();
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(6, -3.6); ctx.lineTo(6, 3.6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,224,106,0.6)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.stroke();
    } else if (id === 'teleport') {
      // 텔레포트 — 잔상과 별
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = '#bff2ff';
      ctx.fillRect(-10, -6, 6, 12);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#e8ffff';
      ctx.beginPath();
      ctx.moveTo(3, -10); ctx.lineTo(5.6, -3); ctx.lineTo(12, 0); ctx.lineTo(5.6, 3); ctx.lineTo(3, 10);
      ctx.lineTo(0.4, 3); ctx.lineTo(-6, 0); ctx.lineTo(0.4, -3);
      ctx.closePath(); ctx.fill();
    } else if (id === 'elemental') {
      // 원소 마법 — 폭발하는 광구
      const g2 = ctx.createRadialGradient(0, 0, 1, 0, 0, 12);
      g2.addColorStop(0, '#ffffff');
      g2.addColorStop(0.5, '#c8a8ff');
      g2.addColorStop(1, 'rgba(140,100,220,0)');
      ctx.fillStyle = g2;
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(200,168,255,0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.stroke();
    } else if (id === 'judgment') {
      // 심판의 일격 — 내려꽂힌 빛의 검 + 십자 후광
      ctx.save();
      ctx.globalAlpha = 0.85;
      const hg = ctx.createLinearGradient(0, -12, 0, 12);
      hg.addColorStop(0, 'rgba(255,246,216,0)');
      hg.addColorStop(0.5, '#fff6d8');
      hg.addColorStop(1, 'rgba(255,214,120,0.2)');
      ctx.fillStyle = hg;
      ctx.fillRect(-1.8, -13, 3.6, 22);
      ctx.beginPath();
      ctx.moveTo(0, 11); ctx.lineTo(-3.4, 5); ctx.lineTo(3.4, 5); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#ffe6a0';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-9, -1); ctx.lineTo(9, -1); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, -8, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (id === 'arrow_rain') {
      // 애로우 레인 — 위에서 내리는 화살 세 발
      for (let i = 0; i < 3; i++) {
        const x = -7 + i * 7, y = -9 + (i % 2) * 4;
        ctx.strokeStyle = i === 1 ? '#ffffff' : '#bfffe0';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 14); ctx.stroke();
        ctx.fillStyle = i === 1 ? '#ffffff' : '#bfffe0';
        ctx.beginPath();
        ctx.moveTo(x, y + 17); ctx.lineTo(x - 2.6, y + 12); ctx.lineTo(x + 2.6, y + 12);
        ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(191,255,224,0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(0, 0, 11, 0.2, Math.PI - 0.2); ctx.stroke();
    } else if (id === 'meteor') {
      // 별빛 유성 — 꼬리를 끄는 별
      ctx.save();
      ctx.rotate(0.5);
      const tg = ctx.createLinearGradient(-12, -12, 6, 6);
      tg.addColorStop(0, 'rgba(216,196,255,0)');
      tg.addColorStop(1, '#f0e6ff');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(-12, -4); ctx.lineTo(6, 2); ctx.lineTo(-10, 2); ctx.closePath(); ctx.fill();
      ctx.restore();
      const mg = ctx.createRadialGradient(2, -2, 1, 2, -2, 9);
      mg.addColorStop(0, '#ffffff');
      mg.addColorStop(0.5, '#d8c4ff');
      mg.addColorStop(1, 'rgba(160,120,240,0)');
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(2, -2, 9, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  },

  /* 요리 아이콘 (HUD 퀵슬롯) */
  foodIcon(ctx, x, y, s) {
    pxRect(ctx, x + 1 * s, y + 7 * s, 12 * s, 3 * s, '#dfe7ee');
    pxRect(ctx, x + 2 * s, y + 8 * s, 10 * s, 1.2 * s, '#ffffff');
    pxRect(ctx, x + 3 * s, y + 2 * s, 8 * s, 4 * s, '#c9772a');
    pxRect(ctx, x + 4 * s, y + 3 * s, 6 * s, 2 * s, '#e8a24a');
    pxRect(ctx, x + 9 * s, y + 2 * s, 2 * s, 4 * s, '#a85a1e');
    pxRect(ctx, x + 5 * s, y - 1 * s, 2 * s, 2 * s, 'rgba(255,240,208,0.75)');
    pxRect(ctx, x + 8 * s, y - 2 * s, 1.6 * s, 2 * s, 'rgba(255,240,208,0.6)');
  },

  /* 적용 중인 버프 (HUD 위) */
  drawBuffs(ctx, g) {
    const buffs = g.player.buffs || [];
    if (!buffs.length) return;
    let x = 14;
    const y = HUD_Y - 28;
    ctx.save();
    for (const b of buffs) {
      const kind = BUFF_KIND[b.kind] || { name: '버프', color: '#ffe9a8' };
      const effect = b.kind === 'def' ? `-${Math.round(b.value * 100)}%`
        : (b.kind === 'crit' || b.kind === 'exp' || b.kind === 'drop' || b.kind === 'move') ? `+${Math.round(b.value * 100)}%`
          : `+${Math.round(b.value)}`;
      const label = `${kind.name} ${effect} · ${Math.ceil(b.time)}s`;
      ctx.font = `bold 11px ${FONT}`;
      const tw = ctx.measureText(label).width + 32;
      if (x + tw > GAME_W - 14) break;
      const k = clamp(b.time / (b.max || b.time || 1), 0, 1);
      ctx.fillStyle = 'rgba(14,20,28,0.88)';
      ctx.fillRect(x, y, tw, 22);
      ctx.fillStyle = kind.color;
      ctx.globalAlpha = 0.2;
      ctx.fillRect(x + 1, y + 1, (tw - 2) * k, 20);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = kind.color;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x + 0.5, y + 0.5, tw - 1, 21);
      ctx.fillStyle = kind.color;
      ctx.fillRect(x + 7, y + 8, 6, 6);
      ctx.fillRect(x + 9, y + 5, 2, 12);
      ctx.fillStyle = '#f4f8ff';
      ctx.textAlign = 'left';
      ctx.fillText(label, x + 18, y + 15);
      x += tw + 6;
    }
    ctx.restore();
  },

  iconButton(ctx, x, y, w, h, kind, g) {
    const on = kind === 'bgm' ? !BGM.muted : (kind === 'mute' ? !Sound.muted : true);
    ctx.fillStyle = on ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.18)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = on ? 'rgba(226,180,90,0.5)' : 'rgba(226,180,90,0.28)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.fillStyle = '#ffe9b8';
    if (kind === 'bgm') {
      /* 음표 + BGM 라벨 — 토글 상태가 바로 보이게 */
      ctx.globalAlpha = BGM.muted ? 0.45 : 1;
      ctx.beginPath();
      ctx.ellipse(-4.5, 1.5, 4.2, 3, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-1, -9, 2, 11);
      ctx.beginPath();
      ctx.moveTo(1, -9);
      ctx.quadraticCurveTo(8, -8, 7.4, -2.4);
      ctx.quadraticCurveTo(6, -5.5, 1, -5);
      ctx.closePath();
      ctx.fill();
      ctx.font = `bold 7px ${NUM_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BGM', 0, 10.5);
      if (BGM.muted) {
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = '#ff9a7a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-8, -10); ctx.lineTo(8, 8);
        ctx.stroke();
      }
    } else if (kind === 'mute') {
      ctx.beginPath();
      ctx.moveTo(-9, -3); ctx.lineTo(-4, -3); ctx.lineTo(2, -8);
      ctx.lineTo(2, 8); ctx.lineTo(-4, 3); ctx.lineTo(-9, 3);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ffe9b8'; ctx.lineWidth = 1.6;
      if (Sound.muted) {
        ctx.beginPath(); ctx.moveTo(5, -5); ctx.lineTo(11, 5); ctx.moveTo(11, -5); ctx.lineTo(5, 5); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(4, 0, 6, -0.9, 0.9); ctx.stroke();
        ctx.beginPath(); ctx.arc(4, 0, 10, -0.9, 0.9); ctx.stroke();
      }
    } else if (kind === 'dex') {
      // 펼친 책
      ctx.fillStyle = '#ffe9b8';
      ctx.fillRect(-10, -8, 9, 16);
      ctx.fillRect(1, -8, 9, 16);
      ctx.fillStyle = '#c9a24a';
      ctx.fillRect(-10, -8, 9, 2.4);
      ctx.fillRect(1, -8, 9, 2.4);
      ctx.fillStyle = '#8a6a2a';
      ctx.fillRect(-1, -8, 2, 16);
      ctx.fillStyle = 'rgba(90,70,30,0.55)';
      for (let i = 0; i < 3; i++) {
        ctx.fillRect(-8, -3 + i * 4, 5, 1.4);
        ctx.fillRect(3, -3 + i * 4, 5, 1.4);
      }
    } else if (kind === 'craft') {
      // 망치 + 모루
      ctx.fillStyle = '#ffe9b8';
      ctx.save();
      ctx.rotate(-0.5);
      ctx.fillRect(-1.6, -9, 3.2, 13);
      ctx.fillRect(-6, -10.5, 12, 5);
      ctx.restore();
      ctx.fillRect(-9, 5, 18, 3.4);
      ctx.fillRect(-5, 5, 3.4, 5);
      ctx.fillRect(2, 5, 3.4, 5);
    } else if (kind === 'home') {
      /* 지붕 + 굴뚝 */
      ctx.fillStyle = '#ffe9b8';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(11, -1);
      ctx.lineTo(-11, -1);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(-8, -1, 16, 10);
      ctx.fillStyle = '#8a6a2a';
      ctx.fillRect(-2.4, 3, 4.8, 6);
      ctx.fillRect(-7, 1.5, 3, 3);
      ctx.fillStyle = '#ffe9b8';
      ctx.fillRect(4, -10, 3, 5);
    } else if (kind === 'save') {
      // 저장 · 이어하기 — 디스크 + 위아래 교환 화살표
      ctx.fillStyle = '#ffe9b8';
      ctx.fillRect(-8, -9, 16, 18);
      ctx.fillStyle = '#8a6a2a';
      ctx.fillRect(-4.5, -9, 9, 5);
      ctx.fillRect(-5.5, 1, 11, 8);
      ctx.fillStyle = '#2a1d12';
      ctx.fillRect(-1.5, -8, 3, 3);
      ctx.fillStyle = '#ffe9b8';
      ctx.beginPath();
      ctx.moveTo(-9, -12); ctx.lineTo(-6, -15); ctx.lineTo(-6, -13.2); ctx.lineTo(-2, -13.2);
      ctx.lineTo(-2, -10.8); ctx.lineTo(-6, -10.8); ctx.lineTo(-6, -9);
      ctx.closePath(); ctx.fill();
    } else {
      // 저장 초기화 (원형 화살표)
      ctx.strokeStyle = '#ffe9b8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 9, 0.6, Math.PI * 1.9); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-2, -10); ctx.lineTo(6, -9); ctx.lineTo(4, -3);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    this.rects.push({ x, y, w, h, action: kind });
  },

  /* ---------------- 미니맵 ---------------- */
  drawMinimap(ctx, g) {
    const map = MAPS[g.player.mapId];
    const x = 718, y = 8, w = 232, h = 100;
    ctx.save();
    ctx.globalAlpha = 0.97;
    ctx.fillStyle = 'rgba(16,22,30,0.92)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(226,180,90,0.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillStyle = 'rgba(226,180,90,0.14)';
    ctx.fillRect(x + 2, y + 2, w - 4, 18);
    ctx.fillStyle = '#ffe9b8';
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(map.name, x + 9, y + 15);

    const innerX = x + 8, innerY = y + 24, innerW = w - 16, innerH = h - 32;
    const sx = innerW / map.width;
    const topY = 150, spanY = 452 - topY;
    const sy = innerH / spanY;
    const mapY = (wy) => innerY + (wy - topY) * sy;

    // 발판
    for (const p of map.platforms) {
      ctx.fillStyle = p.ground ? 'rgba(120,200,120,0.8)' : 'rgba(150,220,150,0.55)';
      ctx.fillRect(innerX + p.x * sx, mapY(p.y) - 2, Math.max(3, p.w * sx), p.ground ? 4 : 3);
    }
    // NPC
    for (const n of map.npcs) {
      ctx.fillStyle = '#ffd84a';
      ctx.fillRect(innerX + n.x * sx - 2, mapY(n.y) - 8, 4, 4);
    }
    // 포탈
    for (const pt of map.portals) {
      ctx.fillStyle = '#67e8ff';
      ctx.fillRect(innerX + (pt.x + pt.w / 2) * sx - 3, mapY(pt.y + pt.h) - 9, 6, 6);
    }
    // 낚시터
    if (map.fishing) {
      ctx.fillStyle = 'rgba(110,214,255,0.9)';
      ctx.fillRect(innerX + map.fishing.waterX * sx, mapY(map.groundY) - 5, map.fishing.waterW * sx, 5);
    }
    // 채집 포인트
    for (const gpoint of (g.gathers || [])) {
      ctx.fillStyle = gpoint.ready ? '#b6ff8a' : 'rgba(140,190,120,0.35)';
      ctx.fillRect(innerX + gpoint.x * sx - 2, mapY(gpoint.y) - 7, 4, 4);
    }
    // 몬스터
    for (const m of g.monsters) {
      if (m.state === 'dead') continue;
      ctx.fillStyle = m.isBoss ? '#ff5a4a'
        : m.type === 'pig' ? '#ff9ad5'
        : m.type === 'mushroom' ? '#ffb45a'
        : m.type === 'star_sprite' ? '#bfe4ff'
        : m.type === 'crystal_golem' ? '#c8b4ff'
        : '#8ef27a';
      const ms = m.isBoss ? 6 : 3;
      ctx.fillRect(innerX + m.x * sx - ms / 2, mapY(m.y) - ms - 2, ms, ms);
    }
    // 플레이어
    const px2 = innerX + g.player.x * sx;
    const py2 = mapY(g.player.y) - 4;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(px2, py2, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(px2, py2, 6, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  },

  /* ---------------- 보스 HP바 ---------------- */
  /* ---------------- 3단계 — 제11장 최종 결전 HUD ---------------- */
  drawRaidHud(ctx, g) {
    const r = g.raid;
    if (!r || !g.player || !g.player.story) return;
    const s = g.player.story;
    const cx = GAME_W / 2;
    ctx.save();
    if (r.phase === 1) {
      const w = 268, x = cx - w / 2, y = 92;
      ctx.fillStyle = 'rgba(12,10,24,0.82)';
      ctx.fillRect(x, y, w, 30);
      ctx.strokeStyle = 'rgba(140,160,255,0.6)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 29);
      ctx.textAlign = 'left';
      ctx.font = `bold 11px ${FONT}`;
      ctx.fillStyle = '#cfe0ff';
      ctx.fillText('1페이즈 · 붙잡힌 초침', x + 10, y + 19);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffb3b3';
      ctx.fillText('E 봉인', x + w - 10, y + 19);
    } else if (r.phase === 2) {
      const w = 430, h = 62, x = cx - w / 2, y = VIEW_BOTTOM - h - 10;
      ctx.fillStyle = 'rgba(8,12,24,0.88)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = 'rgba(143,216,255,0.7)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      ctx.textAlign = 'left';
      ctx.font = `bold 11px ${FONT}`;
      ctx.fillStyle = '#8fd8ff';
      ctx.fillText(`2페이즈 · 되감기 — 침묵 ${Math.round(r.silence * 100)}%`, x + 10, y + 17);
      const bw = w - 20;
      ctx.fillStyle = 'rgba(60,80,120,0.5)';
      ctx.fillRect(x + 10, y + 23, bw, 7);
      if (r.silence > 0) {
        ctx.fillStyle = 'rgba(120,160,255,0.65)';
        ctx.fillRect(x + 10, y + 23, Math.round(bw * r.silence), 7);
      }
      ctx.fillStyle = '#ffe9b8';
      ctx.font = `11px ${FONT}`;
      const last = r.lastLine;
      ctx.fillText(last ? `${last.who} — ${last.text}` : '인연의 화음이 들려옵니다…', x + 10, y + 48);
    } else if (r.phase === 3 || r.phase === 4) {
      const w = 460, h = 66, x = cx - w / 2, y = VIEW_BOTTOM - h - 10;
      ctx.fillStyle = 'rgba(14,10,6,0.9)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = 'rgba(255,214,140,0.75)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      ctx.textAlign = 'left';
      ctx.font = `bold 11px ${FONT}`;
      ctx.fillStyle = '#ffe6a0';
      ctx.fillText('3페이즈 · 마지막 소절 — 합주 게이지', x + 10, y + 17);
      ctx.textAlign = 'right';
      ctx.font = `bold 11px ${NUM_FONT}`;
      ctx.fillStyle = '#ffe9b8';
      ctx.fillText(`${r.capacity}/50`, x + w - 10, y + 17);
      /* 인연 핍 — 9명 × 3단계 음 */
      ctx.textAlign = 'left';
      const b = s.bonds || {};
      let px = x + 10;
      for (const npc of (typeof BOND_NPCS !== 'undefined' ? BOND_NPCS : [])) {
        const t = Math.max(0, Math.min(3, Math.floor(Number(b[npc.id]) || 0)));
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(px + 3, y + 31, 3, 0, Math.PI * 2);
          ctx.fillStyle = i < t ? npc.color : 'rgba(255,255,255,0.12)';
          ctx.fill();
          px += 8;
        }
        px += 4;
      }
      const bw = w - 20;
      ctx.fillStyle = 'rgba(70,50,20,0.55)';
      ctx.fillRect(x + 10, y + 41, bw, 8);
      const prog = r.notes ? Math.min(1, r.noteIdx / r.notes) : 0;
      ctx.fillStyle = '#ffcf6a';
      ctx.fillRect(x + 10, y + 41, Math.round(bw * prog), 8);
      ctx.fillStyle = '#ffe9b8';
      ctx.font = `11px ${FONT}`;
      ctx.fillText(r.noteIdx >= r.notes ? '마지막 박 — 한 번 더 E!' : `E로 연주 · ${r.noteIdx}/${r.notes}`, x + 10, y + 61);
    }
    ctx.restore();
  },

  drawBossBar(ctx, g) {
    const boss = g.monsters.find(m => m.isBoss && m.state !== 'dead') || g.monsters.find(m => m.isBoss);
    if (!boss) return;
    const fade = boss.state === 'dead' ? clamp(1 - boss.deadTimer / 1.4, 0, 1) : 1;
    if (fade <= 0) return;

    const w = 470, h = 18, x = 245, y = 30;
    ctx.save();
    ctx.globalAlpha = fade;

    // 패널
    ctx.fillStyle = 'rgba(12,8,6,0.78)';
    ctx.fillRect(x - 10, y - 26, w + 20, 56);
    ctx.strokeStyle = 'rgba(226,180,90,0.8)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 9, y - 25, w + 18, 54);
    ctx.fillStyle = 'rgba(226,180,90,0.16)';
    ctx.fillRect(x - 8, y - 24, w + 16, 18);

    // 이름
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `bold 16px ${FONT}`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(24,8,4,0.9)';
    ctx.strokeText(boss.name, x + w / 2, y - 9);
    ctx.fillStyle = '#ffe4b0';
    ctx.fillText(boss.name, x + w / 2, y - 9);

    // BOSS 배지
    ctx.textAlign = 'left';
    ctx.font = `bold 11px ${NUM_FONT}`;
    ctx.fillStyle = '#ff8a6a';
    ctx.fillText(boss.type === 'boss2' ? 'BOSS Ⅱ' : 'BOSS', x - 2, y - 9);

    // 바
    ctx.fillStyle = '#1a0808';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#2c0c0c';
    ctx.fillRect(x, y, w, h);
    const ratio = clamp(boss.hp / boss.maxHp, 0, 1);
    const g2 = ctx.createLinearGradient(0, y, 0, y + h);
    g2.addColorStop(0, '#ff8a6a');
    g2.addColorStop(0.45, '#e02a1a');
    g2.addColorStop(1, '#a0140c');
    ctx.fillStyle = g2;
    ctx.fillRect(x, y, Math.round(w * ratio), h);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(x, y + 1, Math.round(w * ratio), 4);
    // 구간 선
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const sx = x + (w / 4) * i;
      ctx.beginPath(); ctx.moveTo(sx + 0.5, y); ctx.lineTo(sx + 0.5, y + h); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(226,180,90,0.55)';
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

    // 수치
    ctx.textAlign = 'right';
    ctx.font = `bold 11px ${NUM_FONT}`;
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    const txt = `${Math.max(0, Math.ceil(boss.hp))} / ${boss.maxHp}`;
    ctx.strokeText(txt, x + w - 6, y + h - 4);
    ctx.fillStyle = '#ffeede';
    ctx.fillText(txt, x + w - 6, y + h - 4);
    ctx.restore();

    // 입장 연출 (컷인 연출 중에는 컷인이 이름을 보여 주므로 겹치지 않게)
    if (g.bossIntro > 0 && !g.cutin) {
      const k = 1 - g.bossIntro / 2.6;
      const a = g.bossIntro > 2.1 ? (2.6 - g.bossIntro) / 0.5 : Math.min(1, g.bossIntro / 0.7);
      ctx.save();
      ctx.globalAlpha = clamp(a, 0, 1);
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10,4,4,0.55)';
      ctx.fillRect(0, 168, GAME_W, 96);
      ctx.strokeStyle = 'rgba(226,60,40,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 168); ctx.lineTo(GAME_W, 168);
      ctx.moveTo(0, 264); ctx.lineTo(GAME_W, 264); ctx.stroke();
      const slide = (1 - Math.min(1, k * 3)) * 40;
      const b2 = boss.type === 'boss2';
      ctx.font = `bold ${b2 ? 34 : 42}px ${NUM_FONT}`;
      ctx.lineWidth = 8;
      ctx.strokeStyle = 'rgba(30,6,4,0.9)';
      ctx.strokeText(boss.name, GAME_W / 2 - slide, 222);
      ctx.fillStyle = b2 ? '#cfe4ff' : '#ffd06a';
      ctx.fillText(boss.name, GAME_W / 2 - slide, 222);
      ctx.font = `bold 14px ${FONT}`;
      ctx.fillStyle = b2 ? '#c8a8ff' : '#ffb9a0';
      ctx.fillText(b2 ? '별이 잠든 제단의 수호자' : '버섯 숲의 지배자', GAME_W / 2 + slide, 248);
      ctx.restore();
    }
  },

  /* 은동이 발바닥 아이콘 */
  pawIcon(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x + 5 * s, y + 5 * s);
    ctx.scale(s, s);
    ctx.fillStyle = '#ffe3b8';
    ctx.beginPath(); ctx.ellipse(6, 11.5, 6.2, 5.2, 0, 0, Math.PI * 2); ctx.fill();
    [[-1.4, 4, 2.6], [3.6, 1.4, 2.7], [8.4, 1.4, 2.7], [13.4, 4, 2.6]].forEach(([tx, ty, r]) => {
      ctx.beginPath(); ctx.arc(tx, ty, r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = 'rgba(178,118,58,0.5)';
    ctx.beginPath(); ctx.ellipse(6, 12, 3.4, 2.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  },

  /* 기타 아이콘 */
  guitarIcon(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x + 7 * s, y + 12 * s);
    ctx.scale(s, s);
    ctx.rotate(-0.28);
    ctx.fillStyle = '#c98a4a';
    ctx.beginPath(); ctx.ellipse(0, 5, 7, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e6ad6a';
    ctx.beginPath(); ctx.ellipse(-1, 4, 4.6, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a4a20';
    ctx.beginPath(); ctx.arc(0, 4, 2.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-1.7, -12, 3.4, 13);
    ctx.fillStyle = '#5a3418';
    ctx.fillRect(-2.5, -15.5, 5, 4);
    ctx.strokeStyle = 'rgba(255,246,214,0.85)';
    ctx.lineWidth = 0.6;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(i * 1.1, -12); ctx.lineTo(i * 0.8, 9); ctx.stroke();
    }
    ctx.restore();
  },

  /* ---------------- 스토리 추적기 (좌측 상단) ---------------- */
  drawStoryTracker(ctx, g) {
    const s = g.player.story;
    if (!s || typeof Story === 'undefined') return;
    /* 챕터 시작 리본이 떠 있는 동안은 같은 내용을 두 번 보이지 않게 추적기를 잠시 숨긴다 */
    if (g.storyBanner && g.storyBanner.style === 'start') return;
    const ch = Story.chapter();
    if (!ch) return;
    const goals = Story.goals(ch, s);
    const bossBar = g.monsters.some(m => m.isBoss && m.state !== 'dead');
    const x = 12, y = bossBar ? 70 : 8, w = 292, lineH = 15;
    const questLine = typeof QuestSystem !== 'undefined' ? QuestSystem.trackerSummary() : '';
    const h = 34 + goals.length * lineH + 22 + (questLine ? 16 : 0);

    ctx.save();
    ctx.fillStyle = 'rgba(14,20,28,0.9)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(226,180,90,0.16)';
    ctx.fillRect(x + 1, y + 1, w - 2, 18);
    ctx.strokeStyle = 'rgba(226,180,90,0.62)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

    const title = s.freePlay
      ? '자유 플레이 · 새 계절'
      : s.ch === 12
        ? (s.ch12Complete ? '제12장 완료 · 자유 플레이' : `제12장 · ${ch.title}`)
        : s.ch === 11
          ? (s.ch11Complete ? '제11장 완료 · 첫불' : `제11장 · ${ch.title}`)
          : s.ch === 10
            ? (s.ch10Complete ? '제10장 완료 · 성소로' : `제10장 · ${ch.title}`)
            : s.ch === 9
              ? (s.ch9Complete ? '제9장 완료 · 잔향의 마을' : `제9장 · ${ch.title}`)
              : s.ch === 8
                ? (s.ch8Complete ? '제8장 완료 · 다음 장 준비 중' : `제8장 · ${ch.title}`)
                : s.ch === 7
                  ? (s.ch7Complete ? '제7장 완료 · 다음 장 준비 중' : `제7장 · ${ch.title}`)
                  : s.ch === 6
                    ? (s.ch6Complete ? '제6장 완료 · 다음 장 준비 중' : `제6장 · ${ch.title}`)
                    : s.ch === 5
                      ? (s.ch5Complete ? '제5장 완료 · 다음 장 준비 중' : `제5장 · ${ch.title}`)
                      : s.ending ? '합주 완료 · 자유 플레이' : `제${ch.n}장 · ${ch.title}`;
    ctx.textAlign = 'left';
    ctx.font = `bold 11px ${FONT}`;
    ctx.fillStyle = '#ffe9b8';
    ctx.fillText(title, x + 9, y + 15);
    ctx.textAlign = 'right';
    ctx.font = `10px ${NUM_FONT}`;
    ctx.fillStyle = 'rgba(255,233,184,0.55)';
    const chapterMark = s.freePlay ? 'STORY'
      : s.ch >= 5 ? (s.ch12Complete ? 'STORY' : `CH ${s.ch}/12`)
        : s.ending ? 'STORY' : `CH ${ch.n}/12`;
    const dday = (typeof Story.dday === 'function') ? Story.dday() : 0;
    if (dday === -1) {
      /* v16 — 매수인 방문 당일 */
      ctx.fillStyle = '#ff7a5a';
      ctx.font = `bold 10px ${NUM_FONT}`;
      ctx.fillText('D-DAY', x + w - 9, y + 15);
      ctx.fillStyle = 'rgba(255,233,184,0.5)';
      ctx.fillText(chapterMark, x + w - 46, y + 15);
    } else if (dday > 0) {
      /* v15 — 매각 D-day (1~7장에서만 흐른다) */
      ctx.fillStyle = '#ffb45a';
      ctx.font = `bold 10px ${NUM_FONT}`;
      ctx.fillText(`D-${dday}`, x + w - 9, y + 15);
      ctx.fillStyle = 'rgba(255,233,184,0.5)';
      ctx.fillText(chapterMark, x + w - 42, y + 15);
    } else {
      ctx.fillText(chapterMark, x + w - 9, y + 15);
    }

    let gy = y + 34;
    ctx.textAlign = 'left';
    for (const gl of goals) {
      ctx.font = `11px ${FONT}`;
      ctx.fillStyle = gl.done ? '#8fe0a8' : '#dcefff';
      const prog = gl.need > 1 ? ` ${gl.prog}/${gl.need}` : '';
      ctx.fillText(`${gl.done ? '✓' : '▸'} ${gl.text}${prog}`, x + 10, gy);
      gy += lineH;
    }

    if (questLine) {
      ctx.font = `10px ${FONT}`;
      ctx.fillStyle = '#ffd89a';
      ctx.fillText(questLine, x + 10, gy + 1);
      gy += 16;
    }

    ctx.font = `10px ${FONT}`;
    ctx.fillStyle = 'rgba(255,240,214,0.55)';
    ctx.fillText('멜로디', x + 10, gy + 4);
    let dotX = x + 54;
    for (const id of Object.keys(MELODY_PIECES)) {
      const own = !!s.pieces[id];
      const meta = MELODY_PIECES[id];
      ctx.beginPath();
      ctx.arc(dotX + 5, gy, 5, 0, Math.PI * 2);
      ctx.fillStyle = own ? meta.color : 'rgba(255,255,255,0.14)';
      ctx.fill();
      if (own) {
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      dotX += 14;
    }
    ctx.fillStyle = 'rgba(255,240,214,0.4)';
    ctx.font = `10px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(`${Story.pieceCount()}/${Object.keys(MELODY_PIECES).length}`, x + w - 9, gy + 4);
    ctx.restore();
  },

  /* ---------------- 스토리 배너 (챕터 완료 · 시작) ---------------- */
  drawStoryBanner(ctx, g) {
    const b = g.storyBanner;
    if (!b || b.t <= 0) return;
    const k = clamp(b.t / b.max, 0, 1);
    const a = k > 0.86 ? (1 - k) / 0.14 : Math.min(1, k / 0.18);
    const cx = GAME_W / 2;
    const style = b.style || 'default';

    /* 3순위 — 챕터 클리어: 시네마틱 배너 + 황금 테두리 + 빛무리 */
    if (style === 'clear') {
      const rise = (1 - clamp(k / 0.22, 0, 1)) * 18;
      ctx.save();
      ctx.globalAlpha = clamp(a, 0, 1);
      /* 배경 띠 */
      const band = ctx.createLinearGradient(0, 118, 0, 300);
      band.addColorStop(0, 'rgba(10,7,4,0)');
      band.addColorStop(0.18, 'rgba(10,7,4,0.82)');
      band.addColorStop(0.82, 'rgba(10,7,4,0.82)');
      band.addColorStop(1, 'rgba(10,7,4,0)');
      ctx.fillStyle = band;
      ctx.fillRect(0, 118, GAME_W, 182);
      /* 뒤로 퍼지는 따뜻한 빛 */
      const glow = ctx.createRadialGradient(cx, 208, 20, cx, 208, 320);
      glow.addColorStop(0, 'rgba(255,222,140,0.20)');
      glow.addColorStop(1, 'rgba(255,180,60,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 110, GAME_W, 200);
      /* 황금 라인 */
      ctx.strokeStyle = 'rgba(240,200,120,0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(cx - 300, 160 + rise); ctx.lineTo(cx + 300, 160 + rise); ctx.stroke();
      ctx.strokeStyle = 'rgba(240,200,120,0.45)';
      ctx.beginPath(); ctx.moveTo(cx - 300, 268 - rise); ctx.lineTo(cx + 300, 268 - rise); ctx.stroke();
      /* 작은 다이아 장식 */
      for (const dx of [-300, 300]) {
        ctx.save();
        ctx.translate(cx + dx, 160 + rise);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#ffd98a';
        ctx.fillRect(-3, -3, 6, 6);
        ctx.restore();
      }
      ctx.textAlign = 'center';
      /* CHAPTER CLEAR */
      ctx.font = `bold 11px ${NUM_FONT}`;
      ctx.fillStyle = 'rgba(255,214,140,0.75)';
      ctx.fillText('CHAPTER  CLEAR', cx, 186 + rise);
      /* 제목 */
      ctx.font = `bold 25px ${FONT}`;
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(30,12,4,0.9)';
      ctx.strokeText(b.title || '', cx, 220 + rise);
      const tg = ctx.createLinearGradient(0, 196, 0, 230);
      tg.addColorStop(0, '#fff8dc');
      tg.addColorStop(0.55, '#ffe29a');
      tg.addColorStop(1, '#f0b455');
      ctx.fillStyle = tg;
      ctx.fillText(b.title || '', cx, 220 + rise);
      /* 설명 */
      ctx.font = `12px ${FONT}`;
      ctx.fillStyle = '#efe0c0';
      (b.lines || []).forEach((ln, i) => ctx.fillText(ln, cx, 244 + i * 17 + rise * 0.4));
      ctx.restore();
      return;
    }

    /* 보스 진정 컷신 — 푸른 등불과 두 줄 대사를 담는 넓은 카드 */
    if (style === 'scene') {
      const w = 700, h = 94, y = 142;
      const slide = (1 - clamp(k / 0.2, 0, 1)) * 20;
      ctx.save();
      ctx.globalAlpha = clamp(a, 0, 1);
      const bg = ctx.createLinearGradient(0, y - slide, 0, y + h - slide);
      bg.addColorStop(0, 'rgba(19,39,54,0.94)');
      bg.addColorStop(1, 'rgba(11,19,30,0.92)');
      ctx.fillStyle = bg;
      ctx.fillRect(cx - w / 2, y - slide, w, h);
      ctx.strokeStyle = 'rgba(155,216,223,0.78)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - w / 2 + 0.5, y - slide + 0.5, w - 1, h - 1);
      ctx.textAlign = 'center';
      ctx.font = `bold 19px ${FONT}`;
      ctx.fillStyle = '#c4edf0';
      ctx.fillText(b.title || '', cx, y - slide + 25, w - 36);
      ctx.font = `12px ${FONT}`;
      ctx.fillStyle = '#e1ebec';
      (b.lines || []).slice(0, 2).forEach((ln, i) => ctx.fillText(ln, cx, y - slide + 50 + i * 20, w - 36));
      ctx.restore();
      return;
    }

    /* 챕터 시작 — 얇은 리본 */
    if (style === 'start') {
      const w = 520, h = 60, y = 126;
      const slide = (1 - clamp(k / 0.2, 0, 1)) * 26;
      ctx.save();
      ctx.globalAlpha = clamp(a, 0, 1);
      ctx.fillStyle = 'rgba(14,10,6,0.78)';
      ctx.fillRect(cx - w / 2, y - slide, w, h);
      ctx.fillStyle = 'rgba(226,180,90,0.18)';
      ctx.fillRect(cx - w / 2 + 2, y - slide + 2, w - 4, 6);
      ctx.strokeStyle = 'rgba(236,196,116,0.85)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(cx - w / 2 + 0.5, y - slide + 0.5, w - 1, h - 1);
      ctx.textAlign = 'center';
      ctx.font = `bold 18px ${FONT}`;
      ctx.fillStyle = '#ffe9b8';
      ctx.fillText(b.title || '', cx, y - slide + 26);
      ctx.font = `12px ${FONT}`;
      ctx.fillStyle = 'rgba(240,226,196,0.85)';
      ctx.fillText((b.lines || [])[0] || '', cx, y - slide + 46, w - 28);
      ctx.restore();
      return;
    }

    const w = 460, h = 74;
    const y = 168;
    ctx.save();
    ctx.globalAlpha = clamp(a, 0, 1);
    ctx.fillStyle = 'rgba(12,8,4,0.72)';
    ctx.fillRect(cx - w / 2, y, w, h);
    ctx.strokeStyle = 'rgba(226,180,90,0.8)';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - w / 2 + 1, y + 1, w - 2, h - 2);
    ctx.fillStyle = 'rgba(226,180,90,0.16)';
    ctx.fillRect(cx - w / 2 + 2, y + 2, w - 4, 24);
    ctx.textAlign = 'center';
    ctx.font = `bold 17px ${FONT}`;
    ctx.fillStyle = '#ffe9b8';
    ctx.fillText(b.title || '', cx, y + 21);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = '#f0e2c4';
    (b.lines || []).forEach((ln, i) => {
      ctx.fillText(ln, cx, y + 44 + i * 17);
    });
    ctx.restore();
  },

  /* ---------------- 4순위: 보스 등장 컷인 ---------------- */
  drawBossCutin(ctx, g) {
    const c = g.cutin;
    if (!c) return;
    const dur = c.dur || 2.9;
    const t = c.t;
    const fade = clamp(t / 0.16, 0, 1) * clamp((dur - t) / 0.3, 0, 1);
    if (fade <= 0) return;
    const img = (typeof Art !== 'undefined' && Art.image) ? Art.image(c.key) : null;

    /* 시네마틱 레터박스 */
    const bar = 56 * clamp(t / 0.3, 0, 1) * (t > dur - 0.32 ? clamp((dur - t) / 0.32, 0, 1) : 1);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = 'rgba(5,4,8,0.94)';
    ctx.fillRect(0, 0, GAME_W, bar);
    ctx.fillRect(0, GAME_H - bar, GAME_W, bar);
    ctx.fillStyle = `rgba(3,3,8,${0.6 * clamp(t / 0.24, 0, 1)})`;
    ctx.fillRect(0, bar, GAME_W, GAME_H - bar * 2);
    /* 이름이 놓이는 오른쪽은 더 어둡게 — 월드 오브젝트가 비치지 않게 */
    const rightG = ctx.createLinearGradient(GAME_W * 0.58, 0, GAME_W, 0);
    rightG.addColorStop(0, 'rgba(4,4,10,0)');
    rightG.addColorStop(1, 'rgba(5,4,10,0.85)');
    ctx.fillStyle = rightG;
    ctx.fillRect(GAME_W * 0.58, bar, GAME_W * 0.42, GAME_H - bar * 2);
    /* 위아래를 어둡게 깔아 월드가 비치지 않게 */
    const topG = ctx.createLinearGradient(0, bar, 0, bar + 150);
    topG.addColorStop(0, 'rgba(3,3,8,0.92)');
    topG.addColorStop(1, 'rgba(3,3,8,0)');
    ctx.fillStyle = topG;
    ctx.fillRect(0, bar, GAME_W, 150);
    const botG = ctx.createLinearGradient(0, GAME_H * 0.62, 0, GAME_H - bar);
    botG.addColorStop(0, 'rgba(3,3,8,0)');
    botG.addColorStop(1, 'rgba(3,3,8,0.96)');
    ctx.fillStyle = botG;
    ctx.fillRect(0, GAME_H * 0.62, GAME_W, GAME_H * 0.38 - bar);

    const inK = clamp(t / 0.46, 0, 1);
    const ease = 1 - Math.pow(1 - inK, 3);
    const outK = clamp((t - (dur - 0.42)) / 0.42, 0, 1);
    const slide = (1 - ease) * 820 - outK * 900;

    if (img) {
      const iw = img.naturalWidth || 16, ih = img.naturalHeight || 9;
      const w = 610, h = w * (ih / iw);
      const cx2 = GAME_W * 0.36 + slide;
      const cy2 = GAME_H * 0.48;
      const skew = 52;

      /* 뒤로 지나가는 속도선 */
      ctx.save();
      ctx.globalAlpha = fade * 0.5 * ease;
      ctx.strokeStyle = c.accent || '#ffb45a';
      for (let i = 0; i < 9; i++) {
        const yy = cy2 - h / 2 + 12 + i * (h / 9);
        const len = 60 + ((i * 37) % 120);
        ctx.lineWidth = 1 + (i % 3) * 0.8;
        ctx.beginPath();
        ctx.moveTo(cx2 - w / 2 - 120 - len + outK * 300, yy);
        ctx.lineTo(cx2 - w / 2 - 120 + outK * 300, yy);
        ctx.stroke();
      }
      ctx.restore();

      /* 비스듬한 액자로 잘라 그리기 */
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx2 - w / 2 + skew, cy2 - h / 2);
      ctx.lineTo(cx2 + w / 2 + skew, cy2 - h / 2);
      ctx.lineTo(cx2 + w / 2 - skew, cy2 + h / 2);
      ctx.lineTo(cx2 - w / 2 - skew, cy2 + h / 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(img, cx2 - w / 2, cy2 - h / 2, w, h);
      /* 어둡게 깔아 글자를 살린다 */
      ctx.fillStyle = 'rgba(8,6,14,0.18)';
      ctx.fillRect(cx2 - w / 2, cy2 - h / 2, w, h);
      ctx.restore();

      /* 액자 테두리 */
      ctx.save();
      ctx.globalAlpha = fade * 0.9;
      ctx.strokeStyle = c.color || '#ffd06a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx2 - w / 2 + skew, cy2 - h / 2);
      ctx.lineTo(cx2 + w / 2 + skew, cy2 - h / 2);
      ctx.lineTo(cx2 + w / 2 - skew, cy2 + h / 2);
      ctx.lineTo(cx2 - w / 2 - skew, cy2 + h / 2);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    /* 루카는 외부 초상화 없이 모자와 등불 실루엣으로 표현한다 */
    if (!img && c.key === 'cutin-captain') {
      const sx = GAME_W * 0.34 + slide * 0.38;
      const sy = GAME_H * 0.57;
      ctx.save();
      ctx.globalAlpha = fade * 0.9;
      const glow = ctx.createRadialGradient(sx - 42, sy + 8, 2, sx - 42, sy + 8, 110);
      glow.addColorStop(0, 'rgba(126,219,226,0.30)'); glow.addColorStop(1, 'rgba(126,219,226,0)');
      ctx.fillStyle = glow; ctx.fillRect(sx - 150, sy - 120, 220, 250);
      ctx.fillStyle = '#172330';
      ctx.beginPath(); ctx.moveTo(sx - 88, sy + 104); ctx.lineTo(sx - 62, sy - 3); ctx.lineTo(sx - 44, sy - 34);
      ctx.lineTo(sx - 21, sy - 4); ctx.lineTo(sx + 1, sy + 104); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#263746'; ctx.fillRect(sx - 63, sy - 63, 40, 42);
      ctx.fillStyle = '#303c4c'; ctx.fillRect(sx - 77, sy - 73, 68, 8);
      ctx.fillRect(sx - 55, sy - 89, 38, 20);
      ctx.fillStyle = '#b7dfe0'; ctx.fillRect(sx - 55, sy - 46, 7, 3); ctx.fillRect(sx - 37, sy - 46, 7, 3);
      ctx.fillStyle = '#8fd8df'; ctx.fillRect(sx - 98, sy + 22, 10, 20);
      ctx.fillStyle = '#d8fff0'; ctx.fillRect(sx - 96, sy + 18, 6, 5);
      ctx.strokeStyle = c.color || '#9bd8df'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx - 97, sy + 47); ctx.lineTo(sx - 104, sy + 82); ctx.stroke();
      ctx.restore();
    }

    /* 이름 · 타이틀 */
    const tx = GAME_W - 44;
    const tAlpha = clamp((t - 0.3) / 0.3, 0, 1) * clamp((dur - t) / 0.3, 0, 1);
    ctx.save();
    ctx.globalAlpha = fade * tAlpha;
    ctx.textAlign = 'right';
    ctx.font = `bold 11px ${NUM_FONT}`;
    ctx.fillStyle = 'rgba(255,214,140,0.8)';
    ctx.fillText('BOSS  APPEARS', tx, 196);
    const nm = c.name || 'BOSS';
    ctx.font = `bold ${nm.length > 8 ? 30 : 40}px ${NUM_FONT}`;
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(20,6,4,0.92)';
    ctx.strokeText(nm, tx, 244);
    const ng = ctx.createLinearGradient(0, 212, 0, 254);
    ng.addColorStop(0, '#fffbe6');
    ng.addColorStop(0.55, c.color || '#ffd06a');
    ng.addColorStop(1, c.accent || '#ff8a6a');
    ctx.fillStyle = ng;
    ctx.fillText(nm, tx, 244);
    ctx.font = `13px ${FONT}`;
    ctx.fillStyle = 'rgba(240,226,206,0.9)';
    ctx.fillText(c.sub || '', tx, 268);
    ctx.strokeStyle = 'rgba(240,200,120,0.6)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(tx - 250, 282);
    ctx.lineTo(tx, 282);
    ctx.stroke();
    ctx.restore();

    /* 진입 섬광 */
    if (t < 0.55) {
      ctx.save();
      ctx.globalAlpha = (1 - t / 0.55) * 0.5;
      ctx.fillStyle = c.color || '#fff2b0';
      ctx.fillRect(0, 0, GAME_W, GAME_H);
      ctx.restore();
    }
    ctx.restore();
  },

  /* ---------------- 3순위: 강화 연출 (패널 위) ---------------- */
  enhanceFx(success, title, itemName) {
    const el = this.enhFxEl || document.getElementById('enhfx');
    if (!el) return;
    let sparks = '';
    if (success) {
      for (let i = 0; i < 16; i++) sparks += `<i style="--i:${i}"></i>`;
    }
    el.innerHTML = success
      ? `<div class="enh-flash"></div><div class="enh-rays"></div><div class="enh-pillar"></div><div class="enh-sparks">${sparks}</div><div class="enh-badge success"><b>${title || '강화 성공!'}</b><span>${itemName || ''}</span></div>`
      : `<div class="enh-soothe"></div><div class="enh-badge soft"><b>${title || '장비는 무사해요'}</b><span>${itemName || ''} · 등급 유지</span></div>`;
    el.classList.remove('run');
    void el.offsetWidth;
    el.classList.add('run');
    if (this._enhT) clearTimeout(this._enhT);
    this._enhT = setTimeout(() => {
      el.innerHTML = '';
      el.classList.remove('run');
    }, 1750);
  },

  /* ---------------- 모닥불 상호작용 안내 ---------------- */
  drawCampfireHint(ctx, cf, cam, t, player) {
    const sx = cf.x - cam.x;
    if (sx < -80 || sx > GAME_W + 80) return;
    /* 합주 연출 중에는 안내를 숨겨 장면을 가리지 않는다 */
    if (this.game && this.game.finaleT > 0) return;
    if (!(Math.abs(player.x - cf.x) < 92 && Math.abs(player.y - cf.y) < 50)) return;
    const bob = Math.sin(t * 5) * 3;
    const ty = cf.y - 138 + bob;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `bold 12px ${FONT}`;
    const label = '↑ / 클릭 · 모닥불';
    const w = ctx.measureText(label).width + 18;
    ctx.fillStyle = 'rgba(255,246,214,0.95)';
    ctx.fillRect(sx - w / 2, ty, w, 22);
    ctx.strokeStyle = '#c99a3a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx - w / 2, ty, w, 22);
    ctx.beginPath();
    ctx.moveTo(sx - 5, ty + 22); ctx.lineTo(sx + 5, ty + 22); ctx.lineTo(sx, ty + 29);
    ctx.closePath(); ctx.fillStyle = 'rgba(255,246,214,0.95)'; ctx.fill();
    ctx.fillStyle = '#8a4a10';
    ctx.fillText(label, sx, ty + 15);
    ctx.restore();
  },

  /* ---------------- 월드 말풍선 ---------------- */
  drawInteractHint(ctx, npc, cam, t, player) {
    const sx = npc.x - cam.x;
    if (sx < -80 || sx > GAME_W + 80) return;
    const near = Math.abs(player.x - npc.x) < 62 && Math.abs(player.y - npc.y) < 40;
    if (!near) return;
    const bob = Math.sin(t * 5) * 3;
    /* 새 NPC 시트는 머리·지팡이가 더 높으므로 Art 헬퍼만큼 힌트를 올린다 */
    const lift = Art.npcHintLift ? Art.npcHintLift(npc) : 0;
    const ty = npc.y - 118 - lift + bob;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `bold 12px ${FONT}`;
    const label = '↑ · 클릭 · 대화';
    const w = ctx.measureText(label).width + 18;
    ctx.fillStyle = 'rgba(255,246,214,0.95)';
    ctx.fillRect(sx - w / 2, ty, w, 22);
    ctx.strokeStyle = '#c99a3a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx - w / 2, ty, w, 22);
    ctx.beginPath();
    ctx.moveTo(sx - 5, ty + 22); ctx.lineTo(sx + 5, ty + 22); ctx.lineTo(sx, ty + 29);
    ctx.closePath(); ctx.fillStyle = 'rgba(255,246,214,0.95)'; ctx.fill();
    ctx.fillStyle = '#6b4a10';
    ctx.fillText(label, sx, ty + 15);
    ctx.restore();
  }
};
