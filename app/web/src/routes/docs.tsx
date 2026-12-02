import { createFileRoute } from "@tanstack/react-router";
import { CopyPrompt } from "@/components/CopyPrompt";
import { useAccounts } from "@/lib/api";
import { ANYTIME, fillPrompt, GENRES, LOOKS_2D, LOOKS_3D, STEPS } from "@/lib/docs";

export const Route = createFileRoute("/docs")({ component: Docs });

const TOC = [...STEPS.map((s) => ({ id: s.id, title: s.title })), { id: "looks", title: "สไตล์ภาพ" }, { id: "genres", title: "แนวบท" }];

const code = "rounded bg-muted px-1 py-px text-[13px]";
const h2 = "scroll-mt-8 text-xl font-semibold tracking-tight";

function Docs() {
  const accounts = useAccounts();
  const account = accounts.data?.[0]?.name;
  const fill = (t: string) => fillPrompt(t, account);

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_200px]">
      <article className="min-w-0 space-y-16 pb-24">
        <header className="max-w-[68ch] space-y-4">
          <h1 className="text-[28px] font-semibold tracking-tight">คู่มือการใช้งาน</h1>
          <p className="text-[15px] leading-relaxed text-muted-foreground">
            repo นี้ทำคลิปการ์ตูนแนวตั้งตั้งแต่ไอเดียจนพร้อมลง โดยสั่งงานผ่าน AI coding agent เป็นประโยคธรรมดา ภาษาไทยหรืออังกฤษก็ได้
            แอปนี้ใช้ดูคลิป ตรวจ และวางแผนลงคลิป ทุกอย่างที่แอปเขียนจะอยู่ในไฟล์เดียวกับที่ agent อ่าน
          </p>
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px]" aria-label="ลำดับงาน">
            {STEPS.map((s, i) => (
              <li key={s.id} className="flex items-center gap-2">
                {i > 0 && (
                  <span className="text-muted-foreground" aria-hidden>
                    →
                  </span>
                )}
                <a href={`#${s.id}`} className="underline decoration-border underline-offset-4 hover:decoration-foreground">
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
          <div className="space-y-2 pt-2">
            <p className="text-[15px]">ไม่แน่ใจว่าต้องทำอะไรต่อ พิมพ์ประโยคนี้ agent จะดูทุกช่องแล้วแนะนำงานถัดไป</p>
            {ANYTIME.map((p) => (
              <CopyPrompt key={p} text={p} />
            ))}
          </div>
        </header>

        {STEPS.map((s) => (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="max-w-[68ch] space-y-4 border-t pt-10">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 id={`${s.id}-h`} className={h2}>
                {s.title}
              </h2>
              {s.skill && <span className="text-[13px] text-muted-foreground">skill {s.skill}</span>}
            </div>
            {s.body.map((p) => (
              <p key={p.slice(0, 24)} className="text-[15px] leading-relaxed">
                {p}
              </p>
            ))}
            <div className="space-y-2">
              <p className="text-[13px] text-muted-foreground">พิมพ์บอก agent</p>
              {s.prompts.map((p) => (
                <CopyPrompt key={p} text={fill(p)} />
              ))}
            </div>
            {s.result && (
              <p className="text-[13px] text-muted-foreground">
                ได้: <span className="text-foreground">{s.result}</span>
              </p>
            )}
          </section>
        ))}

        <section id="looks" aria-labelledby="looks-h" className="space-y-8 border-t pt-10">
          <div className="max-w-[68ch] space-y-4">
            <h2 id="looks-h" className={h2}>
              สไตล์ภาพ
            </h2>
            <p className="text-[15px] leading-relaxed">
              แต่ละช่องเลือกได้หนึ่งสไตล์ตอนสร้างช่อง ค่าเริ่มต้นคือ 3D toon ซึ่งมีฉากและกล้องเคลื่อนได้เต็มที่ ส่วนสไตล์ 2D มีให้เลือก 8 แบบ
              ภาพด้านล่างมาจากไฟล์ตัวอย่างใน repo
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="text-[15px] font-semibold">3D toon</h3>
            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
              {[...LOOKS_3D].reverse().map((l) => (
                <figure key={l.id} className="space-y-2">
                  <img
                    src={`/api/samples/3d/${l.id}`}
                    alt={`ภาพนิ่งจากคลิปตัวอย่าง ${l.title}`}
                    loading="lazy"
                    className="w-full rounded-[4px] border bg-muted"
                  />
                  <figcaption className="text-[13px] text-muted-foreground">
                    <span className="font-semibold text-foreground">{l.title}</span> · {l.body}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-[15px] font-semibold">2D</h3>
            <ul className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4">
              {LOOKS_2D.map((l) => (
                <li key={l.id} className="space-y-2">
                  <img
                    src={`/api/samples/2d/${l.id}`}
                    alt={`ภาพตัวอย่างสไตล์ ${l.name}`}
                    loading="lazy"
                    className="aspect-[9/16] w-full rounded-[4px] border bg-muted object-cover"
                  />
                  <p className="text-[15px] font-semibold">
                    {l.name} <code className={`${code} font-normal text-muted-foreground`}>2d {l.id}</code>
                  </p>
                  <p className="text-[13px] leading-snug text-muted-foreground">{l.body}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="max-w-[68ch] space-y-2">
            <p className="text-[13px] text-muted-foreground">พิมพ์บอก agent</p>
            <CopyPrompt text="สร้างช่องใหม่ ใช้ภาพ 2D สไตล์ [ชื่อสไตล์]" />
            <CopyPrompt text={fill("เปลี่ยนสไตล์ภาพของช่อง {account} เป็น 2D แบบ [ชื่อสไตล์]")} />
            <CopyPrompt text="render คลิปตัวอย่างของทุกสไตล์ให้ดูหน่อย" />
          </div>
        </section>

        <section id="genres" aria-labelledby="genres-h" className="max-w-[68ch] space-y-4 border-t pt-10">
          <h2 id="genres-h" className={h2}>
            แนวบท
          </h2>
          <p className="text-[15px] leading-relaxed">
            แนวบทคือสูตรเขียนบทของคลิปแต่ละแบบ: หาไอเดียแบบไหน เปิดยังไง ลำดับเรื่องยังไง ยาวเท่าไร และจบยังไง ช่องหนึ่งใช้ได้หลายแนว
            ตั้งไว้ในบรรทัด <code className={code}>Genre:</code> ของ ACCOUNT.md repo มาพร้อม 3 แนวที่เคยทำคลิปจริงแล้ว
            แต่ยังไม่ใช่สูตรที่พิสูจน์แล้ว สูตรจะดีขึ้นจากตัวเลขของคลิปที่ลงไปแล้ว และจากสิ่งที่คุณแก้ในบท
          </p>
          <table className="w-full text-left text-[15px]">
            <thead className="text-[13px] text-muted-foreground">
              <tr className="border-b">
                <th className="py-2 pr-4 font-normal">แนว</th>
                <th className="py-2 pr-4 font-normal">คืออะไร</th>
                <th className="py-2 font-normal whitespace-nowrap">ความยาว</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {GENRES.map((g) => (
                <tr key={g.id} className="align-baseline">
                  <td className="py-2.5 pr-4 whitespace-nowrap">
                    <span className="font-semibold">{g.name}</span> <code className={`${code} text-muted-foreground`}>{g.id}</code>
                  </td>
                  <td className="py-2.5 pr-4">{g.body}</td>
                  <td className="py-2.5 whitespace-nowrap tabular-nums text-muted-foreground">{g.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="space-y-2">
            <p className="text-[13px] text-muted-foreground">เพิ่มแนวของตัวเองได้ จากคำอธิบายหรือจากคลิปตัวอย่าง แนวใหม่เริ่มที่สถานะทดลอง</p>
            <CopyPrompt text="เพิ่มแนวบทใหม่ แนวจัดอันดับ" />
            <CopyPrompt text="ทำแนวบทใหม่จากคลิปพวกนี้ (แนบ 2-5 คลิป)" />
          </div>
        </section>
      </article>

      <nav aria-label="ในหน้านี้" className="sticky top-8 hidden self-start lg:block">
        <p className="pb-2 text-[13px] text-muted-foreground">ในหน้านี้</p>
        <ul className="space-y-1.5 text-[13px]">
          {TOC.map((t) => (
            <li key={t.id}>
              <a href={`#${t.id}`} className="text-muted-foreground hover:text-foreground">
                {t.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
