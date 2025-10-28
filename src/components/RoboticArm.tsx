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
    const drawBase = () => {
      const baseRadius = 25;
      
      // Тень основания
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.beginPath();
      ctx.ellipse(actualBasePosition.x + 3, actualBasePosition.y + 3, baseRadius + 5, baseRadius/2, 0, 0, Math.PI * 2);
      ctx.fill();
      
      // Основное основание
      const baseGradient = ctx.createRadialGradient(
        actualBasePosition.x - 8, actualBasePosition.y - 8, 0,
        actualBasePosition.x, actualBasePosition.y, baseRadius
      );
      baseGradient.addColorStop(0, '#5dade2');
      baseGradient.addColorStop(0.7, '#3498db');
      baseGradient.addColorStop(1, '#2980b9');
      
      ctx.fillStyle = baseGradient;
      ctx.beginPath();
      ctx.arc(actualBasePosition.x, actualBasePosition.y, baseRadius, 0, Math.PI * 2);
      ctx.fill();
      
      // Блик на основании
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.beginPath();
      ctx.arc(actualBasePosition.x - 6, actualBasePosition.y - 6, 8, 0, Math.PI * 2);
      ctx.fill();
      
      // Центральное крепление
      ctx.fillStyle = '#34495e';
      ctx.beginPath();
      ctx.arc(actualBasePosition.x, actualBasePosition.y, 8, 0, Math.PI * 2);
      ctx.fill();
    };

    // Рисование основания
    drawBase();

    // Рисование сегментов с объёмом
    let currentPos = actualBasePosition;
    
    segments.forEach((segment: ArmSegment, index: number) => {
      const startX = segment.position.x;
      const startY = segment.position.y;
      const endX = segment.position.x + Math.cos(segment.angle) * segment.length;
      const endY = segment.position.y + Math.sin(segment.angle) * segment.length;
      
      const thickness = strokeWidth * (1 - index * 0.12);
      
      // Тень сегмента
      ctx.save();
      ctx.translate(2, 2);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.lineWidth = thickness + 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      ctx.restore();

      // Основной сегмент с градиентом
      const segmentGradient = ctx.createLinearGradient(
        startX - thickness/2, startY - thickness/2,
        startX + thickness/2, startY + thickness/2
      );
      segmentGradient.addColorStop(0, '#4a90e2');
      segmentGradient.addColorStop(0.5, '#357abd');
      segmentGradient.addColorStop(1, '#2c5aa0');
      
      ctx.strokeStyle = segmentGradient;
      ctx.lineWidth = thickness;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      // Верхний блик на сегменте
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = thickness * 0.3;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      // Объёмный сустав
      const jointRadius = thickness * 0.8;
      
      // Тень сустава
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.beginPath();
      ctx.arc(startX + 2, startY + 2, jointRadius + 2, 0, Math.PI * 2);
      ctx.fill();
      
      // Основной сустав
      const jointGradient = ctx.createRadialGradient(
        startX - jointRadius/3, startY - jointRadius/3, 0,
        startX, startY, jointRadius
      );
      jointGradient.addColorStop(0, '#ff6b6b');
      jointGradient.addColorStop(0.6, '#e74c3c');
      jointGradient.addColorStop(1, '#c0392b');
      
      ctx.fillStyle = jointGradient;
      ctx.beginPath();
      ctx.arc(startX, startY, jointRadius, 0, Math.PI * 2);
      ctx.fill();
      
      // Блик на суставе
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.beginPath();
      ctx.arc(startX - jointRadius/2, startY - jointRadius/2, jointRadius/3, 0, Math.PI * 2);
      ctx.fill();
      
      // Внутреннее кольцо сустава
      ctx.strokeStyle = '#2c3e50';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(startX, startY, jointRadius * 0.6, 0, Math.PI * 2);
      ctx.stroke();

      currentPos = { x: endX, y: endY };
    });

    // Рисование конечного эффектора (захвата)
    // Тень захвата
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.arc(currentPos.x + 2, currentPos.y + 2, 10, 0, Math.PI * 2);
    ctx.fill();
    
    // Основной захват
    const gripperGradient = ctx.createRadialGradient(
      currentPos.x - 3, currentPos.y - 3, 0,
      currentPos.x, currentPos.y, 8
    );
    gripperGradient.addColorStop(0, '#f39c12');
    gripperGradient.addColorStop(0.7, '#e67e22');
    gripperGradient.addColorStop(1, '#d35400');
    
    ctx.fillStyle = gripperGradient;
    ctx.beginPath();
    ctx.arc(currentPos.x, currentPos.y, 8, 0, Math.PI * 2);
    ctx.fill();
    
    // Блик на захвате
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.beginPath();
    ctx.arc(currentPos.x - 2, currentPos.y - 2, 3, 0, Math.PI * 2);
    ctx.fill();

    // Рисование цели (позиция мыши) с эффектами
    ctx.save();
    
    // Пульсирующий эффект
    const pulseScale = 1 + Math.sin(Date.now() * 0.005) * 0.1;
    
    // Внешнее свечение
    ctx.shadowColor = '#f39c12';
    ctx.shadowBlur = 15;
    ctx.strokeStyle = '#f39c12';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(mousePosition.x, mousePosition.y, 12 * pulseScale, 0, Math.PI * 2);
    ctx.stroke();
    
    // Внутренняя точка
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#f39c12';
    ctx.beginPath();
    ctx.arc(mousePosition.x, mousePosition.y, 4, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.setLineDash([]);
    ctx.restore();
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
        background: 'radial-gradient(ellipse at center, #2c3e50 0%, #34495e 50%, #2c3e50 100%)'
      }}
    />
  );
};

export default RoboticArm;