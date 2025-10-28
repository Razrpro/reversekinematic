import React, { useRef, useEffect, useState, useCallback } from 'react';
import { InverseKinematics } from '../utils/inverseKinematics';
import type { Vector2D, ArmSegment } from '../utils/inverseKinematics';

interface RoboticArmProps {
  segmentLengths?: number[];
  basePosition?: Vector2D;
  strokeWidth?: number;
  baseColor?: string;
  armColor?: string;
  jointColor?: string;
}

const RoboticArm: React.FC<RoboticArmProps> = ({
  segmentLengths = [100, 80, 60, 50, 40], // 5 сегментов более подходящей длины
  basePosition,
  strokeWidth = 8,
  baseColor = '#2c3e50',
  armColor = '#3498db',
  jointColor = '#e74c3c'
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mousePosition, setMousePosition] = useState<Vector2D>({ x: 0, y: 0 });
  const [actualBasePosition, setActualBasePosition] = useState<Vector2D>({ x: 400, y: 500 });
  const ikRef = useRef<InverseKinematics | null>(null);

  // Инициализация IK системы
  useEffect(() => {
    const finalBasePosition = basePosition || actualBasePosition;
    ikRef.current = new InverseKinematics(segmentLengths, finalBasePosition);
    setActualBasePosition(finalBasePosition);
  }, [segmentLengths, basePosition, actualBasePosition]);

  // Обработка движения мыши
  const handleMouseMove = useCallback((event: MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    setMousePosition({ x, y });
  }, []);

  // Настройка размера канваса
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      
      // Обновляем базовую позицию при изменении размера
      const newBasePosition = { 
        x: window.innerWidth / 2, 
        y: window.innerHeight - 50 
      };
      setActualBasePosition(newBasePosition);
      
      if (ikRef.current) {
        ikRef.current.setBasePosition(newBasePosition);
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('mousemove', handleMouseMove);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [handleMouseMove]);

  // Функция рисования роборуки
  const drawArm = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !ikRef.current) return;

    // Очистка канваса
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Решение обратной кинематики
    const segments = ikRef.current.solve(mousePosition);

    // Рисование основания
    ctx.fillStyle = baseColor;
    ctx.beginPath();
    ctx.arc(actualBasePosition.x, actualBasePosition.y, 15, 0, Math.PI * 2);
    ctx.fill();

    // Рисование сегментов
    let currentPos = actualBasePosition;
    
    segments.forEach((segment: ArmSegment, index: number) => {
      const endX = segment.position.x + Math.cos(segment.angle) * segment.length;
      const endY = segment.position.y + Math.sin(segment.angle) * segment.length;

      // Рисование сегмента
      ctx.strokeStyle = armColor;
      ctx.lineWidth = strokeWidth * (1 - index * 0.15); // Уменьшение толщины к концу
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(segment.position.x, segment.position.y);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      // Рисование сустава
      ctx.fillStyle = jointColor;
      const jointRadius = (strokeWidth / 2) * (1 - index * 0.1);
      ctx.beginPath();
      ctx.arc(segment.position.x, segment.position.y, jointRadius, 0, Math.PI * 2);
      ctx.fill();

      currentPos = { x: endX, y: endY };
    });

    // Рисование конечного эффектора (захвата)
    ctx.fillStyle = jointColor;
    ctx.beginPath();
    ctx.arc(currentPos.x, currentPos.y, 6, 0, Math.PI * 2);
    ctx.fill();

    // Рисование цели (позиция мыши)
    ctx.strokeStyle = '#f39c12';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(mousePosition.x, mousePosition.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }, [mousePosition, actualBasePosition, strokeWidth, baseColor, armColor, jointColor]);

  // Анимационный цикл
  useEffect(() => {
    let animationId: number;
    
    const animate = () => {
      drawArm();
      animationId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    };
  }, [drawArm]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        cursor: 'crosshair',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
      }}
    />
  );
};

export default RoboticArm;