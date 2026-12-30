"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { ProfilePage, type Part, type Profile, type SaveRequest, type UploadRequest } from "@/registry/bases/base/blocks/profile-page/components/profile-page"

const WORDS = {
  en: {
    name: "Noor Hadley",
    headline: "Makes maps people can actually read",
    web: "Website",
    phone: "Phone",
    about: "About",
    aboutText: "I draw walking maps for small towns and teach a weekend class on reading them.",
    work: "Experience",
    role: "Map designer",
    workPlace: "Independent studio",
    workPeriod: "2022 to now",
    study: "Education",
    course: "Diploma in design",
    school: "Evening college",
    skills: "Skills",
    tags: ["Drawing", "Surveying", "Teaching"],
    files: "Files",
    file: "portfolio.pdf",
  },
  ar: {
    name: "نور الهادي",
    headline: "ترسم خرائط يسهل على الناس قراءتها",
    web: "الموقع",
    phone: "الهاتف",
    about: "نبذة",
    aboutText: "أرسم خرائط مشي للبلدات الصغيرة، وأقدم درسًا في نهاية الأسبوع عن قراءتها.",
    work: "الخبرة",
    role: "مصممة خرائط",
    workPlace: "مرسم مستقل",
    workPeriod: "من 2022 إلى الآن",
    study: "التعليم",
    course: "دبلوم في التصميم",
    school: "الكلية المسائية",
    skills: "المهارات",
    tags: ["الرسم", "المسح الميداني", "التدريس"],
    files: "الملفات",
    file: "portfolio.pdf",
  },
}

// These stand in for your server.
const wait = (ms = 500) => new Promise((resolve) => setTimeout(resolve, ms))
async function save({ part }: SaveRequest) {
  await wait()
  return { ok: true as const, part: { ...part, version: part.version + 1 } as Part }
}
async function upload({ file, onProgress }: UploadRequest) {
  const url = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
  onProgress(0.5)
  await wait()
  return { ok: true as const, id: `${file.name}-${file.size}`, url }
}

export default function ProfilePageDemo() {
  const params = useParams<{ lang?: string }>()
  const words = WORDS[params?.lang === "ar" ? "ar" : "en"]
  const profile: Profile = {
    id: "demo",
    header: {
      id: "header",
      version: 1,
      kind: "header",
      name: words.name,
      headline: words.headline,
      links: [
        { id: "l1", label: words.web, url: "/portfolio" },
        { id: "l2", label: words.phone, url: "000 000 000" },
      ],
      linksVisibility: "members",
    },
    sections: [
      { id: "about", version: 1, kind: "text", title: words.about, visibility: "public", text: words.aboutText },
      { id: "work", version: 1, kind: "entries", title: words.work, visibility: "public", entries: [{ id: "w1", title: words.role, place: words.workPlace, period: words.workPeriod, text: "" }] },
      { id: "study", version: 1, kind: "entries", title: words.study, visibility: "members", entries: [{ id: "s1", title: words.course, place: words.school, period: "2021", text: "" }] },
      { id: "skills", version: 1, kind: "tags", title: words.skills, visibility: "public", tags: words.tags },
      { id: "files", version: 1, kind: "files", title: words.files, visibility: "private", files: [{ id: "f1", name: words.file, url: "/portfolio.pdf" }] },
    ],
  }
  return (
    <div className="mx-auto w-full max-w-2xl">
      <ProfilePage viewer="owner" profile={profile} onSave={save} onUpload={upload} />
    </div>
  )
}
