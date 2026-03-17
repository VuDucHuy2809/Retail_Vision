'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Camera, RotateCcw, Loader2, AlertCircle, Upload, VideoOff, X, RefreshCcw, RefreshCw } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useSession } from 'next-auth/react'
import { useDetection } from '@/hooks/useDetection'
import api from '@/lib/api'
import Webcam from 'react-webcam'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'

interface CameraCaptureProps {
  onCaptureStart?: () => void
  onProcessingStart?: () => void
  onCaptureComplete?: () => void
  onError?: (error: string) => void
}

export default function CameraCapture({ 
  onCaptureStart, 
  onProcessingStart, 
  onCaptureComplete, 
  onError 
}: CameraCaptureProps) {
  const webcamRef = useRef<Webcam>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  
  const [isCameraActive, setIsCameraActive] = useState(false)
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment')
  const [error, setError] = useState<string>('')
  const [cameraPermission, setCameraPermission] = useState<'prompt' | 'granted' | 'denied'>('prompt')
  const [capturedImage, setCapturedImage] = useState<string | null>(null)
  const [showPreview, setShowPreview] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [isIOS, setIsIOS] = useState(false)
  const [cameraConstraints, setCameraConstraints] = useState<MediaStreamConstraints>({
    video: {
      facingMode: 'environment',
      width: { ideal: 1280 },
      height: { ideal: 720 }
    },
    audio: false
  })

  const { data: session } = useSession()
  const { setCurrentDetection } = useDetection()

  // Check if iOS
  useEffect(() => {
    const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
    setIsIOS(iOS)
  }, [])

  // Initialize camera - iOS compatible
  const startCamera = useCallback(async () => {
    try {
      setError('')
      
      // iOS Chrome/Safari require user gesture for camera access
      // We need to ensure this is called from a user gesture
      
      // For iOS, use more specific constraints
      const constraints = isIOS 
        ? {
            video: {
              facingMode: facingMode,
              width: { ideal: 1280, max: 1920 },
              height: { ideal: 720, max: 1080 },
              // iOS requires specific constraints
              frameRate: { ideal: 30 },
              aspectRatio: { ideal: 1.7777777778 } // 16:9
            },
            audio: false
          }
        : {
            video: {
              facingMode: facingMode,
              width: { ideal: 1280 },
              height: { ideal: 720 }
            },
            audio: false
          }

      // Try to get camera stream directly
      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      
      // If we get the stream, permission is granted
      setCameraPermission('granted')
      setIsCameraActive(true)
      
      // Clean up stream if we're not using it directly
      // (react-webcam will request its own stream)
      stream.getTracks().forEach(track => track.stop())
      
    } catch (error: any) {
      console.error('Camera initialization error:', error)
      
      let errorMessage = 'Unable to access camera.'
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        errorMessage = 'Camera permission denied. Please allow camera access.'
        setCameraPermission('denied')
        
        // For iOS, provide specific instructions
        if (isIOS) {
          errorMessage += ' On iOS, you may need to: 1) Tap "Allow" when prompted 2) Check Settings > Safari > Camera permissions 3) Try again in a new browser tab.'
        }
      } else if (error.name === 'NotFoundError') {
        errorMessage = 'No camera found on this device.'
      } else if (error.name === 'NotReadableError') {
        errorMessage = 'Camera is already in use by another application.'
      } else if (error.name === 'OverconstrainedError') {
        errorMessage = 'Camera constraints could not be met. Try flipping camera.'
      } else if (error.message) {
        errorMessage = error.message
      }
      
      setError(errorMessage)
      setIsCameraActive(false)
      onError?.(errorMessage)
    }
  }, [facingMode, isIOS, onError])

  // Switch camera - with iOS specific handling
  const switchCamera = useCallback(() => {
    const newFacingMode = facingMode === 'user' ? 'environment' : 'user'
    setFacingMode(newFacingMode)
    
    // iOS specific constraints
    const constraints = isIOS
      ? {
          video: {
            facingMode: newFacingMode,
            width: { ideal: 1280, max: 1920 },
            height: { ideal: 720, max: 1080 },
            frameRate: { ideal: 30 },
            aspectRatio: { ideal: 1.7777777778 }
          },
          audio: false
        }
      : {
          video: {
            facingMode: newFacingMode,
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        }
    
    setCameraConstraints(constraints)
    
    // Restart camera with new facing mode
    setIsCameraActive(false)
    setTimeout(() => {
      startCamera()
    }, 100)
  }, [facingMode, isIOS, startCamera])

  // Capture image - iOS compatible
  const captureImage = useCallback(() => {
    if (!webcamRef.current) {
      setError('Camera not ready')
      return
    }

    try {
      // Use getScreenshot for cross-browser compatibility
      const imageSrc = webcamRef.current.getScreenshot({
        width: 1280,
        height: 720,
      })

      if (imageSrc) {
        setCapturedImage(imageSrc)
        setShowPreview(true)
      } else {
        throw new Error('Failed to get screenshot')
      }
    } catch (error: any) {
      console.error('Capture error:', error)
      setError('Failed to capture image. Please try again.')
    }
  }, [])

  // Retake photo
  const handleRetake = () => {
    setCapturedImage(null)
    setShowPreview(false)
    setError('')
  }

  // Upload captured image
  const uploadImage = async () => {
    if (!capturedImage || !session?.accessToken) {
      const errorMsg = !session?.accessToken ? 'Please sign in to upload images' : 'No image captured'
      setError(errorMsg)
      onError?.(errorMsg)
      return
    }

    setIsUploading(true)
    setUploadProgress(0)
    setError('')

    try {
      // Convert base64 to blob - iOS compatible method
      const base64Data = capturedImage.split(',')[1] || capturedImage
      const binaryString = atob(base64Data)
      const bytes = new Uint8Array(binaryString.length)
      
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i)
      }
      
      const blob = new Blob([bytes], { type: 'image/jpeg' })
      
      const file = new File([blob], `capture-${Date.now()}.jpg`, {
        type: 'image/jpeg'
      })

      const formData = new FormData()
      formData.append('file', file)
      formData.append('name', `Camera Capture ${new Date().toLocaleString()}`)

      setUploadProgress(30)
      onCaptureStart?.()

      const uploadResponse = await api.post('/detections', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const progress = Math.round((progressEvent.loaded * 70) / progressEvent.total) + 30
            setUploadProgress(progress)
          }
        }
      })

      setUploadProgress(90)
      onProcessingStart?.()

      if (uploadResponse.data) {
        setCurrentDetection(uploadResponse.data)
        setUploadProgress(100)
        
        // Show success briefly
        await new Promise(resolve => setTimeout(resolve, 1000))
        
        setCapturedImage(null)
        setShowPreview(false)
        setIsUploading(false)
        setUploadProgress(0)
        onCaptureComplete?.()
      }
    } catch (error: any) {
      console.error('Upload failed:', error)
      setIsUploading(false)
      setUploadProgress(0)
      
      const errorMsg = error.response?.data?.detail || 
                      error.response?.data?.message || 
                      error.message || 
                      'Upload failed. Please try again.'
      setError(errorMsg)
      onError?.(errorMsg)
    }
  }

  // Handle camera errors
  const handleCameraError = (error: string | DOMException) => {
    console.error('Webcam error:', error)
    
    if (typeof error === 'string') {
      setError(error)
    } else if (error instanceof DOMException) {
      if (error.name === 'NotAllowedError') {
        const iosMsg = isIOS 
          ? 'Camera permission denied. On iOS, you may need to: 1) Tap "Allow" when prompted 2) Check Settings > Safari/Camera permissions 3) Try again in a new browser tab.'
          : 'Camera permission denied. Please allow camera access.'
        setError(iosMsg)
        setCameraPermission('denied')
      } else if (error.name === 'NotFoundError') {
        setError('No camera found on this device.')
      } else if (error.name === 'OverconstrainedError') {
        setError('Camera constraints could not be met. Try flipping camera or using a different browser.')
      } else {
        setError(`Camera error: ${error.message}`)
      }
    }
    
    setIsCameraActive(false)
  }

  // Request camera permission with user gesture
  const handleStartCamera = () => {
    // This must be called from a user gesture on iOS
    startCamera()
  }

  // Initialize camera on mount - but don't auto-start on iOS
  useEffect(() => {
    // Don't auto-start on iOS as it requires user gesture
    if (!isIOS) {
      startCamera()
    }
    
    return () => {
      setIsCameraActive(false)
    }
  }, [startCamera, isIOS])

  const isLoading = isUploading
  const showError = error && !isLoading

  return (
    <div className="space-y-6">
      {/* Error Alert */}
      {showError && (
        <Alert variant="destructive" className="animate-in fade-in">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="space-y-2">
            <p>{error}</p>
            {cameraPermission === 'denied' && (
              <div className="flex flex-wrap gap-2 mt-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  className="text-xs h-8"
                  onClick={() => window.open('https://support.google.com/chrome/answer/2693767', '_blank')}
                >
                  Chrome Help
                </Button>
                {isIOS && (
                  <Button 
                    variant="outline" 
                    size="sm"
                    className="text-xs h-8"
                    onClick={() => window.open('https://support.apple.com/en-us/HT203033', '_blank')}
                  >
                    iOS Safari Help
                  </Button>
                )}
              </div>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Upload Progress */}
      {isUploading && (
        <div className="space-y-2 animate-in fade-in">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">
              Uploading and processing...
            </span>
            <span className="font-medium">{uploadProgress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2.5">
            <div 
              className="bg-primary h-2.5 rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Main Camera/Preview Area */}
      <div className="relative bg-black rounded-xl overflow-hidden shadow-lg min-h-[400px]">
        {isCameraActive && !showPreview && (
          <>
            <Webcam
              ref={webcamRef}
              audio={false}
              screenshotFormat="image/jpeg"
              videoConstraints={cameraConstraints.video}
              className="w-full h-full object-cover"
              onUserMediaError={handleCameraError}
              mirrored={facingMode === 'user'}
              forceScreenshotSourceSize={true} // iOS compatibility
              screenshotQuality={0.92}
            />
            
            {/* Capture overlay grid */}
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute inset-4 border-2 border-white/40 rounded-xl">
                <div className="absolute top-1/3 left-0 right-0 h-px bg-white/30" />
                <div className="absolute top-2/3 left-0 right-0 h-px bg-white/30" />
                <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/30" />
                <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/30" />
              </div>
              
              {/* Focus point */}
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                <div className="w-16 h-16 border-4 border-white/50 rounded-full animate-pulse" />
              </div>
            </div>
          </>
        )}

        {showPreview && capturedImage && (
          <div className="relative w-full h-full min-h-[400px]">
            <img 
              src={capturedImage} 
              alt="Captured preview" 
              className="w-full h-full object-contain bg-black"
              loading="eager"
            />
            <div className="absolute top-4 right-4 bg-black/50 backdrop-blur-sm rounded-full p-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={handleRetake}
                className="h-8 w-8 rounded-full hover:bg-white/20"
              >
                <RefreshCw className="h-4 w-4 text-white" />
              </Button>
            </div>
          </div>
        )}

        {!isCameraActive && !showPreview && (
          <div className="w-full h-full min-h-[400px] flex flex-col items-center justify-center p-8 bg-gradient-to-br from-gray-900 to-black">
            {cameraPermission === 'denied' ? (
              <>
                <VideoOff className="h-16 w-16 text-red-500 mb-4 animate-pulse" />
                <p className="text-center text-white font-semibold text-lg mb-3">
                  Camera Access Required
                </p>
                <p className="text-center text-gray-400 mb-6 max-w-md text-sm">
                  Please enable camera access in your browser settings to use this feature
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button 
                    onClick={handleStartCamera} 
                    variant="outline" 
                    className="border-gray-600 text-white hover:bg-gray-800"
                  >
                    <Camera className="h-4 w-4 mr-2" />
                    Retry Camera
                  </Button>
                  <Button 
                    variant="ghost"
                    className="text-gray-400 hover:text-white"
                    onClick={() => {
                      if (isIOS) {
                        window.open('https://support.apple.com/en-us/HT203033', '_blank')
                      } else {
                        window.open('https://support.google.com/chrome/answer/2693767', '_blank')
                      }
                    }}
                  >
                    {isIOS ? 'iOS Help' : 'Browser Help'}
                  </Button>
                </div>
              </>
            ) : (
              <>
                <Camera className="h-16 w-16 text-gray-600 mb-4" />
                <p className="text-center text-white font-semibold text-lg mb-2">
                  {isIOS ? 'Camera Ready' : 'Camera Loading...'}
                </p>
                <p className="text-center text-gray-400 text-sm mb-6">
                  {isIOS 
                    ? 'Tap the button below to start camera (iOS requires user action)'
                    : 'Please wait while we initialize the camera'}
                </p>
                <Button 
                  onClick={handleStartCamera}
                  className="min-w-[160px]"
                  size="lg"
                >
                  <Camera className="h-4 w-4 mr-2" />
                  Start Camera
                </Button>
                {isIOS && (
                  <p className="text-xs text-gray-500 mt-4 max-w-sm text-center">
                    Note: On iOS, camera access requires a direct user action. Make sure to tap "Allow" when prompted.
                  </p>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Camera Controls */}
      <div className="flex flex-wrap justify-center gap-4">
        {isCameraActive && !showPreview && !isUploading && (
          <>
            <Button 
              onClick={captureImage}
              className="min-w-[160px] h-14 text-lg shadow-lg hover:shadow-xl transition-all duration-200"
              size="lg"
            >
              <Camera className="h-6 w-6 mr-3" />
              Capture Photo
            </Button>
            
            <Button 
              variant="outline" 
              onClick={switchCamera}
              className="min-w-[140px] h-14 border-2"
              size="lg"
              disabled={!isIOS ? false : undefined} // iOS may not support camera switching well
              title={isIOS ? "Camera switching may not work reliably on iOS" : ""}
            >
              <RotateCcw className="h-5 w-5 mr-2" />
              Flip Camera
            </Button>
          </>
        )}

        {showPreview && capturedImage && (
          <div className="flex flex-col sm:flex-row gap-4 w-full justify-center">
            <Button 
              variant="outline" 
              onClick={handleRetake}
              disabled={isUploading}
              className="min-w-[140px] h-14 border-2 border-red-500 hover:bg-red-50 hover:text-red-600"
              size="lg"
            >
              <X className="h-5 w-5 mr-2" />
              Retake
            </Button>
            
            <Button 
              onClick={uploadImage}
              disabled={isUploading || !session?.accessToken}
              className="min-w-[160px] h-14 text-lg bg-green-600 hover:bg-green-700 shadow-lg hover:shadow-xl transition-all duration-200"
              size="lg"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-5 w-5 mr-2" />
                  Upload & Process
                </>
              )}
            </Button>
          </div>
        )}

        {!isCameraActive && !showPreview && cameraPermission !== 'denied' && !isIOS && (
          <Button 
            onClick={handleStartCamera}
            className="min-w-[180px] h-14 text-lg"
            size="lg"
          >
            <Camera className="h-5 w-5 mr-2" />
            Start Camera
          </Button>
        )}
      </div>

      {/* Instructions */}
      <div className="text-center space-y-3">
        {isCameraActive && !showPreview && (
          <>
            <p className="text-base font-medium text-foreground">
              Position the product within the frame
            </p>
            <div className="flex flex-wrap justify-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse"></div>
                <span className="text-muted-foreground">Good lighting</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse"></div>
                <span className="text-muted-foreground">Clear background</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse"></div>
                <span className="text-muted-foreground">Steady hands</span>
              </div>
            </div>
          </>
        )}

        {showPreview && (
          <div className="animate-in fade-in">
            <p className="text-base font-medium text-foreground mb-2">
              Review your capture
            </p>
            <p className="text-sm text-muted-foreground">
              Make sure the product is clear before uploading
            </p>
          </div>
        )}

        {!isCameraActive && cameraPermission !== 'denied' && (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              {isIOS 
                ? "On iOS, camera access requires user permission. Tap 'Start Camera' to begin."
                : "Camera permission will be requested when starting"}
            </p>
            {isIOS && (
              <div className="text-xs text-yellow-600 bg-yellow-50 p-2 rounded-lg max-w-md mx-auto">
                <p className="font-medium">iOS Note:</p>
                <p>1. Tap "Start Camera" button</p>
                <p>2. Allow camera permission when prompted</p>
                <p>3. If issues persist, try Safari browser</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Camera Info */}
      {isCameraActive && !showPreview && (
        <div className="text-xs text-center text-muted-foreground pt-4 border-t">
          <p>
            Using {facingMode === 'user' ? 'front' : 'back'} camera • Tap "Flip Camera" to switch
            {isIOS && " (iOS may have limited camera switching)"}
          </p>
        </div>
      )}

      {/* Preview Dialog for larger view (optional) */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Review Capture</DialogTitle>
          </DialogHeader>
          {capturedImage && (
            <div className="relative">
              <img 
                src={capturedImage} 
                alt="Full preview" 
                className="w-full rounded-lg max-h-[60vh] object-contain"
                loading="eager"
              />
              <div className="absolute top-4 right-4">
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={handleRetake}
                  className="rounded-full"
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2 flex-col sm:flex-row">
            <Button variant="outline" onClick={handleRetake}>
              <X className="h-4 w-4 mr-2" />
              Retake
            </Button>
            <Button onClick={uploadImage} disabled={isUploading}>
              {isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload & Process
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}