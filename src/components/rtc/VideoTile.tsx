import React, { useEffect, useRef } from "react"

interface Props {
  stream: MediaStream | null
  label?: string
  muted?: boolean
  mirror?: boolean
  contain?: boolean
  className?: string
  placeholder?: string
}

const VideoTile: React.FC<Props> = ({ stream, label, muted, mirror, contain, className = "", placeholder }) => {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.srcObject = stream
    if (stream) el.play().catch(() => {})
  }, [stream])

  return (
    <div className={`relative overflow-hidden rounded-lg bg-black ${className}`}>
      <video
        ref={ref}
        autoPlay
        playsInline
        muted={muted}
        className={`h-full w-full ${contain ? "object-contain" : "object-cover"} ${mirror ? "-scale-x-100" : ""} ${stream ? "" : "hidden"}`}
      />
      {!stream && (
        <div className="absolute inset-0 flex items-center justify-center text-xs text-gray-400 px-2 text-center">
          {placeholder || "No video"}
        </div>
      )}
      {label && (
        <span className="absolute bottom-1 left-1 rounded bg-black/60 px-2 py-0.5 text-xs text-white">{label}</span>
      )}
    </div>
  )
}

export default VideoTile
