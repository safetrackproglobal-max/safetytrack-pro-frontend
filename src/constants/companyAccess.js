// Company tools need a registered company account (decision 2026-12-15). The server enforces the same rule
// (COMPANY_ONLY_API in app.py); this file only decides what the screens show.
export const SUPPORT_EMAIL = 'info@safetrackproglobal.com';
export const COMPANY_REQUIRED_TITLE = 'Company account required';
export const COMPANY_REQUIRED_TEXT =
  'This tool is for registered companies: it works with your sites, people, permits and records together. Register your company, or contact the SafeTrack Pro team.';

export const COMPANY_ONLY_PATHS = [
  '/today', '/ready-check', '/roll-call', '/site-sign-in', '/inspections', '/capa', '/injury-cases', '/sif', '/satellite',
  '/first-aid', '/ehs-tools', '/contractors', '/competence', '/workplace-voice', '/analytics', '/hse-management', '/esg', '/tasks', '/training',
  '/chemicals', '/emissions', '/legal-register', '/culture-surveys', '/supplier-evaluation', '/emergency-plans', '/team', '/tenders',
];

const FREE_TYPES = ['super_admin', 'safetypro', 'safety_pro', 'platform_owner'];

export const hasCompany = (user) => !!user && (!!user.company_id || FREE_TYPES.includes(String(user.user_type || '').toLowerCase())
  || user.is_super_admin === true || user.is_platform_owner === true || user.is_system_team === true);

export const needsCompany = (path) => COMPANY_ONLY_PATHS.some((p) => path === p || String(path || '').startsWith(`${p}/`) || String(path || '').startsWith(`${p}?`));
