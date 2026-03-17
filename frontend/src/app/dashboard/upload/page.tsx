'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Upload, Camera, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react'
import ImageUploader from '@/components/features/ImageUploader'
import CameraCapture from '@/components/features/CameraCapture'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Alert, AlertDescription } from '@/components/ui/alert'

export default function UploadPage() {
  const [activeTab, setActiveTab] = useState<'upload' | 'camera'>('upload')
  const [isProcessing, setIsProcessing] = useState(false)
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'processing' | 'success' | 'error'>('idle')
  const { data: session, status: sessionStatus } = useSession()
  const router = useRouter()

  const handleUploadComplete = () => {
    setUploadStatus('success')
    // Redirect to dashboard after a delay
    setTimeout(() => {
      router.push('/dashboard')
    }, 2000)
  }

  const handleUploadStart = () => {
    setUploadStatus('uploading')
  }

  const handleProcessingStart = () => {
    setUploadStatus('processing')
  }

  const handleError = () => {
    setUploadStatus('error')
  }

  if (sessionStatus === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!session) {
    return (
      <div className="container max-w-4xl mx-auto p-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center space-y-4">
              <AlertCircle className="h-12 w-12 mx-auto text-muted-foreground" />
              <h2 className="text-2xl font-bold">Sign In Required</h2>
              <p className="text-muted-foreground">
                Please sign in to upload and analyze images
              </p>
              <Button onClick={() => router.push('/login')}>
                Sign In
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container max-w-4xl mx-auto p-6 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">Upload & Analyze</h1>
        <p className="text-muted-foreground">
          Upload retail product images or capture from camera for AI analysis
        </p>
      </div>

      {/* Status Alert */}
      {uploadStatus === 'uploading' && (
        <Alert className="bg-blue-50 border-blue-200">
          <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
          <AlertDescription className="text-blue-700">
            Uploading image... Please wait
          </AlertDescription>
        </Alert>
      )}

      {uploadStatus === 'processing' && (
        <Alert className="bg-purple-50 border-purple-200">
          <Loader2 className="h-4 w-4 animate-spin text-purple-600" />
          <AlertDescription className="text-purple-700">
            Processing image with AI... This may take a moment
          </AlertDescription>
        </Alert>
      )}

      {uploadStatus === 'success' && (
        <Alert className="bg-green-50 border-green-200">
          <CheckCircle2 className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-700">
            Image processed successfully! Redirecting to dashboard...
          </AlertDescription>
        </Alert>
      )}

      {uploadStatus === 'error' && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Upload failed. Please try again.
          </AlertDescription>
        </Alert>
      )}

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="upload" className="flex items-center space-x-2">
            <Upload className="h-4 w-4" />
            <span>Upload File</span>
          </TabsTrigger>
          <TabsTrigger value="camera" className="flex items-center space-x-2">
            <Camera className="h-4 w-4" />
            <span>Use Camera</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upload" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Upload Image</CardTitle>
              <CardDescription>
                Upload an image file from your device
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ImageUploader 
                onUploadStart={handleUploadStart}
                onProcessingStart={handleProcessingStart}
                onUploadComplete={handleUploadComplete}
                onError={handleError}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="camera" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Capture from Camera</CardTitle>
              <CardDescription>
                Use your device camera to capture an image
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <CameraCapture 
                  onCaptureStart={handleUploadStart}
                  onProcessingStart={handleProcessingStart}
                  onCaptureComplete={handleUploadComplete}
                  onError={handleError}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Tips Section */}
      <Card className="bg-muted/50">
        <CardHeader>
          <CardTitle className="text-lg">Tips for Best Results</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm">
            <li className="flex items-start space-x-2">
              <div className="h-2 w-2 rounded-full bg-primary mt-1.5"></div>
              <span>Ensure good lighting for clear images</span>
            </li>
            <li className="flex items-start space-x-2">
              <div className="h-2 w-2 rounded-full bg-primary mt-1.5"></div>
              <span>Position products with minimal overlap</span>
            </li>
            <li className="flex items-start space-x-2">
              <div className="h-2 w-2 rounded-full bg-primary mt-1.5"></div>
              <span>Use high-resolution images for better accuracy</span>
            </li>
            <li className="flex items-start space-x-2">
              <div className="h-2 w-2 rounded-full bg-primary mt-1.5"></div>
              <span>Supported formats: JPG, PNG, WebP (max 10MB)</span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}