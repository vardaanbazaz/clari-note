import Link from "next/link"
import { Button } from "@/components/ui/button"
import { FileX, ArrowLeft } from "lucide-react"

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-6">
        <div className="bg-muted rounded-full p-6 w-24 h-24 mx-auto flex items-center justify-center">
          <FileX className="h-12 w-12 text-muted-foreground" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold font-sans">Note Not Found</h1>
          <p className="text-muted-foreground font-serif max-w-md">
            The note you're looking for doesn't exist or you don't have permission to view it.
          </p>
        </div>
        <Link href="/dashboard">
          <Button>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </Link>
      </div>
    </div>
  )
}
