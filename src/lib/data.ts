import { supabase, isSupabaseConfigured } from './supabase';
import type { Chapter, Photo, WebsiteSettings, BirthdaySettings } from '../types';
export const defaultTitles = ['Hello, World','First Smiles','Little Giggles','Rolling Over','Tiny Discoveries','Tasty Firsts','Sitting Tall','Little Conversations','On the Move','First Tooth','Standing Tall','Almost One'];
export async function getChapters(includeDrafts=false):Promise<Chapter[]> { if(!isSupabaseConfigured) return []; let q=supabase.from('monthly_chapters').select('*').order('display_order',{ascending:true}); if(!includeDrafts) q=q.eq('is_published',true); const {data,error}=await q; if(error) throw error; return (data||[]) as Chapter[]; }
export async function getPhotos(includeDrafts=false):Promise<Photo[]> { if(!isSupabaseConfigured) return []; let q=supabase.from('photos').select('*').order('display_order',{ascending:true}); if(!includeDrafts) q=q.eq('is_published',true); const {data,error}=await q; if(error) throw error; return (data||[]) as Photo[]; }
export async function getWebsiteSettings():Promise<WebsiteSettings|null>{ if(!isSupabaseConfigured)return null; const {data,error}=await supabase.from('website_settings').select('*').limit(1).maybeSingle(); if(error) throw error; return data as WebsiteSettings|null; }
export async function getBirthdaySettings():Promise<BirthdaySettings|null>{ if(!isSupabaseConfigured)return null; const {data,error}=await supabase.from('birthday_settings').select('*').limit(1).maybeSingle(); if(error) throw error; return data as BirthdaySettings|null; }
export async function requireCreator():Promise<boolean>{ if(!isSupabaseConfigured)return false; const {data:{user}}=await supabase.auth.getUser(); if(!user?.email)return false; const {data,error}=await supabase.rpc('is_creator'); return !error && Boolean(data); }

// ---- Birth date & month logic -------------------------------------------
// Vihaan was born on 24 June 2026. Month N covers (birth + N-1 months, birth + N months].
// 1st month ends 24 Jul, 2nd ends 24 Aug, 3rd ends 24 Sep ... 12th ends 24 Jun 2027.
export const BIRTH_YEAR = 2026, BIRTH_MONTH = 6, BIRTH_DAY = 24;
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export function monthForDate(date: string): number {
  const [y, m, d] = date.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return 1;
  let n = (y - BIRTH_YEAR) * 12 + (m - BIRTH_MONTH);
  if (d > BIRTH_DAY) n += 1;
  return Math.min(12, Math.max(1, n));
}
export function photoMonth(p: Photo, chapters: Chapter[]): number | null {
  if (p.photo_date) return monthForDate(p.photo_date);
  return chapters.find(c => c.id === p.month_id)?.month_number ?? null;
}
export function photosForMonth(photos: Photo[], chapters: Chapter[], month: number): Photo[] {
  return photos
    .filter(p => photoMonth(p, chapters) === month)
    .sort((a, b) => (a.photo_date || '9999').localeCompare(b.photo_date || '9999') || a.display_order - b.display_order);
}
export function formatDate(date?: string | null): string {
  if (!date) return '';
  const [y, m, d] = date.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return date;
  return `${d} ${MON[m - 1]} ${y}`;
}
export function monthRangeLabel(n: number): string {
  const s = new Date(BIRTH_YEAR, BIRTH_MONTH - 1 + (n - 1), BIRTH_DAY);
  const e = new Date(BIRTH_YEAR, BIRTH_MONTH - 1 + n, BIRTH_DAY);
  const f = (x: Date, y = false) => `${x.getDate()} ${MON[x.getMonth()]}${y ? ' ' + x.getFullYear() : ''}`;
  return `${f(s)} – ${f(e, true)}`;
}
