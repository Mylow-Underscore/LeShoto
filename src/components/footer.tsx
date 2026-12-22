import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-[#2A2A40] bg-[#0A0A0F] px-6 py-12">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4">
        <span className="text-lg font-black tracking-[0.05em]">THE SHOTO<span className="text-[#FF66C4]">.</span></span>
        <span className="text-xs text-[#8B88A8]">23 rue Georges Clémenceau · 11000 Carcassonne · leshotomangashop@gmail.com · 06 33 87 09 64</span>
        <div className="flex gap-5">
          {["Instagram", "TikTok", "Facebook"].map((r, i) => (
            <a key={r} href={["https://www.instagram.com/leshoto_mangacafe/", "https://www.tiktok.com/@leshoto_mangacafe", "https://www.facebook.com/profile.php?id=61586734014038"][i]} target="_blank" rel="noopener noreferrer" className="text-[13px] text-[#8B88A8] no-underline transition-colors hover:text-[#FF66C4]">{r}</a>
          ))}
        </div>
      </div>
      <div className="mx-auto mt-4 flex max-w-[1200px] flex-wrap items-center justify-between gap-4">
        <span className="text-xs text-[#8B88A8]">© {new Date().getFullYear()} Le Shoto Manga Café. Tous droits réservés.</span>
        <div className="flex gap-5">
          <Link href="/confidentialite" className="text-xs text-[#8B88A8] no-underline transition-colors hover:text-[#FF66C4]">Politique de confidentialité</Link>
          <Link href="/conditions" className="text-xs text-[#8B88A8] no-underline transition-colors hover:text-[#FF66C4]">Conditions générales de vente</Link>
        </div>
        <span className="text-xs text-[#8B88A8]">Site par <a href="https://www.instagram.com/wyloz._/" target="_blank" rel="noopener noreferrer" className="text-[#FF66C4] no-underline transition-colors hover:text-[#F0C040]">Wyloz.</a></span>
      </div>
    </footer>
  );
}
