import { Send, ShieldCheck, Sparkles, HeartHandshake, Target } from 'lucide-react';
import { getStoreSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export default async function AboutPage() {
  const settings = await getStoreSettings();

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <section className="liquid-glass rounded-3xl p-8 text-center shadow-sm sm:p-12">
        <span className="inline-block rounded-full bg-[#0071e3]/10 px-3.5 py-1 text-xs font-semibold text-[#0071e3]">
          អំពី {settings.store_name}
        </span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
          {settings.about_title}
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed opacity-75 sm:text-base">
          {settings.about_description}
        </p>
      </section>

      <div className="grid gap-5 sm:grid-cols-2">
        {[
          {
            icon: Sparkles,
            title: 'តើពួកយើងជានរណា (Who We Are)',
            desc: `${settings.store_name} គឺជាវេទិកាទិញទំនិញអនឡាញដែលផ្តល់ជូនទាំងផលិតផលប្រើប្រាស់ប្រចាំថ្ងៃ និងសេវាកម្មឌីជីថលគុណភាពខ្ពស់។`,
          },
          {
            icon: Target,
            title: 'បេសកកម្ម (Our Mission)',
            desc: settings.about_mission,
          },
          {
            icon: ShieldCheck,
            title: 'ចក្ខុវិស័យ (Our Vision)',
            desc: settings.about_vision,
          },
          {
            icon: HeartHandshake,
            title: 'អតិថិជនជាចម្បង (Customer First)',
            desc: 'ក្រុមការងារជំនួយការ ២៤/៧ ត្រៀមខ្លួនជួយដោះស្រាយរាល់បញ្ហាជូនអតិថិជនគ្រប់ពេលវេលា។',
          },
        ].map((card) => (
          <div
            key={card.title}
            className="surface-card rounded-3xl p-6 transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="mb-3 inline-flex rounded-2xl bg-[#0071e3]/10 p-3 text-[#0071e3]">
              <card.icon className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-bold">{card.title}</h2>
            <p className="mt-2 text-sm leading-relaxed opacity-75">{card.desc}</p>
          </div>
        ))}
      </div>

      <section className="surface-card rounded-3xl p-8 text-center">
        <h2 className="text-xl font-bold">ត្រូវការជំនួយ ឬសាកសួរព័ត៌មានបន្ថែម?</h2>
        <p className="mt-2 text-sm opacity-70">
          ទាក់ទងមកកាន់ក្រុមការងាររបស់យើងតាមរយៈ Telegram ផ្ទាល់។
        </p>
        <a
          href={settings.store_contact_url}
          target="_blank"
          rel="noreferrer"
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#0071e3] px-6 py-3 text-sm font-semibold text-white hover:opacity-90"
        >
          <Send className="h-4 w-4" />
          ទាក់ទង Telegram ឥឡូវនេះ
        </a>
      </section>
    </div>
  );
}
