import { GithubButton } from "@/components/atom/github-button"

export default function GithubButtonDemo() {
  return (
    <div className="flex items-center gap-2">
      <GithubButton url="https://github.com/databayt/codebase" />
      <GithubButton url="https://github.com/databayt/codebase" showLabel />
    </div>
  )
}
