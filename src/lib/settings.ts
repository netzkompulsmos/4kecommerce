import { query } from '@/lib/db';
import type { RowDataPacket } from 'mysql2';

export interface StoreSettings {
  store_name: string;
  store_logo_url: string;
  store_contact_url: string;
  currency_symbol: string;
  home_hero_title: string;
  home_hero_description: string;
  home_banner_url: string;
  about_title: string;
  about_description: string;
  about_mission: string;
  about_vision: string;
}

const DEFAULTS: StoreSettings = {
  store_name: '4K STORE',
  store_logo_url: '/img/logo/logome.png',
  store_contact_url: 'https://t.me/nate1234567890',
  currency_symbol: '$',
  home_hero_title: 'Curated Goods & Digital Essentials',
  home_hero_description:
    'ហាងទំនិញអនឡាញគុណភាពខ្ពស់ ទំនុកចិត្ត ១០០% ដឹកជញ្ជូនរហ័ស និងទូទាត់ងាយស្រួលតាម KHQR និងធនាគារឈានមុខ។',
  home_banner_url: '/img/logo/banner.png',
  about_title: 'ហាងទំនិញឌីជីថល និងសម្លៀកបំពាក់ទំនើប',
  about_description:
    'យើងផ្តោតលើគុណភាព តម្លៃសមរម្យ ទំនុកចិត្ត ១០០% និងសេវាកម្មរហ័សទាន់ចិត្តសម្រាប់អតិថិជនទាំងអស់នៅកម្ពុជា។',
  about_mission:
    'ផ្តល់បទពិសោធន៍ទិញទំនិញដ៏ងាយស្រួល សុវត្ថិភាព និងតម្លាភាពជាមួយការទូទាត់តាម KHQR និងធនាគារ។',
  about_vision:
    'ក្លាយជាហាងអនឡាញដែលអតិថិជនជឿទុកចិត្តបំផុត ដោយមានការធានាពេញលេញលើរាល់ការបញ្ជាទិញ។',
};

export async function getStoreSettings(): Promise<StoreSettings> {
  try {
    const rows = await query<RowDataPacket[]>(
      'SELECT setting_name, setting_value FROM system_settings'
    );
    const map: Record<string, string> = {};
    for (const row of rows) {
      map[String(row.setting_name)] = String(row.setting_value ?? '');
    }
    return {
      store_name: map.store_name || DEFAULTS.store_name,
      store_logo_url: map.store_logo_url || DEFAULTS.store_logo_url,
      store_contact_url: map.store_contact_url || DEFAULTS.store_contact_url,
      currency_symbol: map.currency_symbol || DEFAULTS.currency_symbol,
      home_hero_title: map.home_hero_title || DEFAULTS.home_hero_title,
      home_hero_description:
        map.home_hero_description || DEFAULTS.home_hero_description,
      home_banner_url: map.home_banner_url || DEFAULTS.home_banner_url,
      about_title: map.about_title || DEFAULTS.about_title,
      about_description: map.about_description || DEFAULTS.about_description,
      about_mission: map.about_mission || DEFAULTS.about_mission,
      about_vision: map.about_vision || DEFAULTS.about_vision,
    };
  } catch {
    return DEFAULTS;
  }
}
