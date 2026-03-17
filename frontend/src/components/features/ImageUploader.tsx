'use client'

import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useDetection } from '@/hooks/useDetection'
import { useSession } from 'next-auth/react'
import { Upload, Camera, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import api from '@/lib/api'

interface ImageUploaderProps {
  onUploadStart?: () => void
  onProcessingStart?: () => void
  onUploadComplete?: () => void
  onError?: (error: string) => void
}

export default function ImageUploader({ 
  onUploadStart, 
  onProcessingStart, 
  onUploadComplete, 
  onError 
}: ImageUploaderProps) {
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'processing' | 'success' | 'error'>('idle')
  const [progress, setProgress] = useState<number>(0)
  const [errorMessage, setErrorMessage] = useState<string>('')
  const { setCurrentDetection } = useDetection()
  const { data: session } = useSession()

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0 || !session?.accessToken) return

    const file = acceptedFiles[0]
    await uploadImage(file)
  }, [session])

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.webp']
    },
    multiple: false,
    disabled: uploadStatus !== 'idle' || !session?.accessToken,
    maxSize: 10 * 1024 * 1024, // 10MB
  })

  const uploadImage = async (file: File) => {
    if (!session?.accessToken) {
      setErrorMessage('Please sign in to upload images')
      onError?.('Please sign in to upload images')
      return
    }

    onUploadStart?.()
    setUploadStatus('uploading')
    setProgress(10) // Start progress
    setErrorMessage('')

    const formData = new FormData()
    formData.append('file', file)
    formData.append('name', `Detection ${new Date().toLocaleString()}`)
    // Optional: Add Gemini analysis
    // formData.append('use_gemini', 'true')

    try {
      // Simulate progress during upload
      setProgress(30)
      
      const uploadResponse = await api.post('/detections', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        // You could add progress tracking here if needed
        // onUploadProgress: (progressEvent) => {
        //   const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total)
        //   setProgress(percentCompleted)
        // }
      })

      // Update progress to processing phase
      onProcessingStart?.()
      setUploadStatus('processing')
      setProgress(60)

      // Your backend handles everything in one step, so we have the complete result
      if (uploadResponse.data) {
        setCurrentDetection(uploadResponse.data)
        
        // Simulate processing progress
        const processingInterval = setInterval(() => {
          setProgress(prev => {
            if (prev >= 90) {
              clearInterval(processingInterval)
              return 100
            }
            return prev + 10
          })
        }, 500)

        // Complete after some time
        setTimeout(() => {
          clearInterval(processingInterval)
          setProgress(100)
          setUploadStatus('success')
          onUploadComplete?.()
          
          // Reset after success
          setTimeout(() => {
            setUploadStatus('idle')
            setProgress(0)
          }, 2000)
        }, 3000)
      }
    } catch (error: any) {
      console.error('Upload failed:', error)
      setUploadStatus('error')
      const errorMsg = error.response?.data?.detail || 
                      error.response?.data?.message || 
                      error.message || 
                      'Upload failed. Please try again.'
      setErrorMessage(errorMsg)
      onError?.(errorMsg)
      
      // Reset after error
      setTimeout(() => {
        setUploadStatus('idle')
        setProgress(0)
        setErrorMessage('')
      }, 3000)
    }
  }

  const handleButtonClick = () => {
    if (uploadStatus === 'idle' && session?.accessToken) {
      open()
    }
  }

  const isLoading = uploadStatus === 'uploading' || uploadStatus === 'processing'
  const isSuccess = uploadStatus === 'success'

  return (
    <div className="space-y-4">
      {/* Status Alerts */}
      {errorMessage && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {errorMessage}
          </AlertDescription>
        </Alert>
      )}

      {isSuccess && (
        <Alert className="bg-green-50 border-green-200">
          <CheckCircle2 className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-700">
            Image processed successfully! Your detection results are ready.
          </AlertDescription>
        </Alert>
      )}

      {/* Upload Button */}
      <div className="flex space-x-4">
        <Button
          onClick={handleButtonClick}
          disabled={isLoading || !session?.accessToken}
          className="flex-1"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              {uploadStatus === 'uploading' ? 'Uploading...' : 'Processing...'}
            </>
          ) : (
            <>
              <Upload className="h-4 w-4 mr-2" />
              Upload Image
            </>
          )}
        </Button>
      </div>

      {/* Progress Bar */}
      {(isLoading || isSuccess) && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">
              {uploadStatus === 'uploading' ? 'Uploading image...' : 
               uploadStatus === 'processing' ? 'Processing with AI...' : 
               'Complete!'}
            </span>
            <span className="font-medium">{progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2.5">
            <div 
              className="bg-primary h-2.5 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          {uploadStatus === 'processing' && (
            <p className="text-xs text-muted-foreground">
              Detecting objects, analyzing positioning, and generating insights...
            </p>
          )}
        </div>
      )}

      {/* Dropzone */}
      <Card>
        <CardContent className="p-6">
          <div
            {...getRootProps()}
            className={`
              border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
              ${isDragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25'}
              ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}
              ${!session?.accessToken ? 'opacity-50 cursor-not-allowed' : ''}
            `}
            onClick={handleButtonClick}
          >
            <input {...getInputProps()} />
            
            {isLoading ? (
              <div className="space-y-4">
                <div className="relative">
                  <Loader2 className="h-12 w-12 mx-auto animate-spin text-primary" />
                </div>
                <div className="space-y-2">
                  <p className="font-medium">
                    {uploadStatus === 'uploading' ? 'Uploading Image...' : 'Processing with AI...'}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {uploadStatus === 'uploading' 
                      ? 'Sending image to server...' 
                      : 'Detecting objects and analyzing retail positioning...'
                    }
                  </p>
                </div>
              </div>
            ) : isSuccess ? (
              <div className="space-y-4">
                <CheckCircle2 className="h-12 w-12 mx-auto text-green-500" />
                <div className="space-y-2">
                  <p className="font-medium text-green-600">Upload Complete!</p>
                  <p className="text-sm text-muted-foreground">
                    Your image has been processed successfully
                  </p>
                </div>
              </div>
            ) : isDragActive ? (
              <div className="space-y-2">
                <Upload className="h-12 w-12 mx-auto mb-4 text-primary" />
                <p className="font-medium">Drop the image here</p>
                <p className="text-sm text-muted-foreground">
                  Release to upload and analyze
                </p>
              </div>
            ) : !session?.accessToken ? (
              <div className="space-y-2">
                <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="font-medium">Please sign in to upload images</p>
              </div>
            ) : (
              <div className="space-y-2">
                <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="font-medium">Drag & drop an image here</p>
                <p className="text-sm text-muted-foreground">
                  or click to select a file
                </p>
                <p className="text-xs text-muted-foreground">
                  Supports JPG, PNG, WebP • Max 10MB
                </p>
                <div className="pt-4 text-xs text-muted-foreground">
                  <p>AI will detect: Products, Brands, Shelf Positioning</p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}