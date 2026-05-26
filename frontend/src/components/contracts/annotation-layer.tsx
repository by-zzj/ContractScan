"use client";

import { useState, useRef, useCallback } from "react";
import { AnnotationPopover } from "./annotation-popover";
import type { UserAnnotation } from "@/hooks/use-annotations";
import { cn } from "@/lib/utils";

interface AnnotationLayerProps {
  annotations: UserAnnotation[];
  scale: number;
  pageNumber: number;
  pageWidth: number;
  pageHeight: number;
  activeAnnotationId: string | null;
  onAnnotationClick: (id: string, event: React.MouseEvent) => void;
  onAnnotationCreate: (rect: {
    page: number;
    x: number;
    y: number;
    width: number;
    height: number;
  }) => void;
  className?: string;
}

export function AnnotationLayer({
  annotations,
  scale,
  pageNumber,
  pageWidth,
  pageHeight,
  activeAnnotationId,
  onAnnotationClick,
  onAnnotationCreate,
  className,
}: AnnotationLayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragRect, setDragRect] = useState<{
    x: number; y: number; width: number; height: number;
  } | null>(null);
  const [popoverAnnotation, setPopoverAnnotation] = useState<UserAnnotation | null>(null);
  const [popoverPos, setPopoverPos] = useState<{ x: number; y: number } | null>(null);

  const pageAnnotations = annotations.filter((a) => a.position.page === pageNumber);

  const getRelativePos = useCallback(
    (e: React.MouseEvent) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return {
        x: (e.clientX - rect.left) / scale,
        y: (e.clientY - rect.top) / scale,
      };
    },
    [scale]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      // Only start drag on left button without modifiers
      if (e.button !== 0 || e.altKey || e.metaKey) return;
      const pos = getRelativePos(e);
      setDragging(true);
      setDragStart(pos);
      setDragRect(null);
      setPopoverAnnotation(null);
    },
    [getRelativePos]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!dragging || !dragStart) return;
      const pos = getRelativePos(e);
      setDragRect({
        x: Math.min(dragStart.x, pos.x),
        y: Math.min(dragStart.y, pos.y),
        width: Math.abs(pos.x - dragStart.x),
        height: Math.abs(pos.y - dragStart.y),
      });
    },
    [dragging, dragStart, getRelativePos]
  );

  const handleMouseUp = useCallback(
    () => {
      if (!dragging || !dragRect) {
        setDragging(false);
        return;
      }
      setDragging(false);
      setDragStart(null);

      // Minimum 10px to register as intentional annotation
      if (dragRect.width > 10 && dragRect.height > 10) {
        onAnnotationCreate({
          page: pageNumber,
          x: dragRect.x / pageWidth,
          y: dragRect.y / pageHeight,
          width: dragRect.width / pageWidth,
          height: dragRect.height / pageHeight,
        });
      }
      setDragRect(null);
    },
    [dragging, dragRect, pageNumber, pageWidth, pageHeight, onAnnotationCreate]
  );

  const handleAnnotationClick = useCallback(
    (ann: UserAnnotation, e: React.MouseEvent) => {
      e.stopPropagation();
      onAnnotationClick(ann.id, e);
      // Show popover near click
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect) {
        setPopoverPos({
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        });
        setPopoverAnnotation(ann);
      }
    },
    [onAnnotationClick]
  );

  return (
    <div
      ref={containerRef}
      className={cn(
        "absolute inset-0 cursor-crosshair",
        dragging && "cursor-crosshair",
        className
      )}
      style={{ width: pageWidth * scale, height: pageHeight * scale }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={() => {
        if (dragging) {
          setDragging(false);
          setDragStart(null);
          setDragRect(null);
        }
      }}
    >
      {/* Existing annotations */}
      {pageAnnotations.map((ann) => {
        const { x, y, width, height } = ann.position;
        const isActive = ann.id === activeAnnotationId;
        return (
          <div
            key={ann.id}
            className={cn(
              "absolute rounded-sm border-2 transition-all duration-150 cursor-pointer",
              "hover:shadow-md hover:scale-[1.02]",
              isActive && "ring-2 ring-primary/40 z-10"
            )}
            style={{
              left: `${x * pageWidth * scale}px`,
              top: `${y * pageHeight * scale}px`,
              width: `${width * pageWidth * scale}px`,
              height: `${height * pageHeight * scale}px`,
              backgroundColor: `${ann.color}30`,
              borderColor: isActive ? ann.color : `${ann.color}80`,
              zIndex: isActive ? 10 : 1,
            }}
            onClick={(e) => handleAnnotationClick(ann, e)}
          />
        );
      })}

      {/* Drag preview */}
      {dragRect && (
        <div
          className="absolute border-2 border-dashed border-primary/60 bg-primary/10 rounded-sm pointer-events-none"
          style={{
            left: `${dragRect.x * scale}px`,
            top: `${dragRect.y * scale}px`,
            width: `${dragRect.width * scale}px`,
            height: `${dragRect.height * scale}px`,
          }}
        />
      )}

      {/* Popover */}
      {popoverAnnotation && (
        <AnnotationPopover
          annotation={{
            id: popoverAnnotation.id,
            type: popoverAnnotation.annotationType as "highlight" | "comment",
            color: popoverAnnotation.color,
            content: popoverAnnotation.content,
            createdAt: popoverAnnotation.createdAt,
          }}
          position={popoverPos}
          onClose={() => setPopoverAnnotation(null)}
        />
      )}
    </div>
  );
}
