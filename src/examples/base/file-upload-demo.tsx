"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  FileUpload,
  type UploadedFile,
  type UploadFn,
} from "@/registry/bases/base/blocks/file-upload/components/file-upload"

const TEXT = {
  en: {
    hint: "A file with “fail” in its name fails the first time.",
    ready: "Ready to send: {n}",
    error: "The server could not take this file.",
  },
  ar: {
    hint: "الملف الذي يحتوي اسمه على fail يفشل في المرة الأولى.",
    ready: "الملفات الجاهزة: {n}",
    error: "تعذّر على الخادم استلام هذا الملف.",
  },
}

export default function FileUploadDemo() {
  const params = useParams<{ lang?: string }>()
  const t = TEXT[params?.lang === "ar" ? "ar" : "en"]
  const [files, setFiles] = React.useState<UploadedFile[]>([])
  const failed = React.useRef(new WeakSet<File>())

  // Stands in for a real upload.
  const upload: UploadFn = (file, { signal, onProgress }) =>
    new Promise((resolve) => {
      let percent = 0
      const timer = setInterval(() => {
        percent += 8
        onProgress(percent)
        const fails = file.name.includes("fail") && !failed.current.has(file)
        if (percent < (fails ? 50 : 100)) return
        clearInterval(timer)
        if (fails) failed.current.add(file)
        resolve(fails ? { ok: false, error: t.error } : { ok: true, id: file.name })
      }, 200)
      signal.addEventListener("abort", () => clearInterval(timer))
    })

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-3 p-6">
      <FileUpload
        upload={upload}
        onChange={setFiles}
        accept="image/*,.pdf"
        maxSize={5 * 1024 * 1024}
        maxFiles={5}
      />
      <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
        <span>{t.hint}</span>
        <span>{t.ready.replace("{n}", String(files.length))}</span>
      </div>
    </div>
  )
}
