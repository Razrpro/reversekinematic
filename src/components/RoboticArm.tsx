import React, { useRef, useEffect, useState, useCallback } from 'react';
import { InverseKinematics } from '../utils/inverseKinematics';
import type { Vector2D, ArmSegment } from '../utils/inverseKinematics';

interface RoboticArmProps {
  segmentLengths?: number[];
  leftBasePosition?: Vector2D;
  rightBasePosition?: Vector2D;
  strokeWidth?: number;
  baseColor?: string;
  armColor?: string;
  jointColor?: string;
}

const RoboticArm: React.FC<RoboticArmProps> = ({
  segmentLengths = [80, 60, 50, 40, 30], // Более компактные размеры для двух рук
  leftBasePosition,
  rightBasePosition,
  strokeWidth = 6,
  baseColor = '#2c3e50',
  armColor = '#3498db',
  jointColor = '#e74c3c'
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mousePosition, setMousePosition] = useState<Vector2D>({ x: 0, y: 0 });
  const [leftActualBasePosition, setLeftActualBasePosition] = useState<Vector2D>({ x: 300, y: 440 });
  const [rightActualBasePosition, setRightActualBasePosition] = useState<Vector2D>({ x: 500, y: 440 });
  const leftIkRef = useRef<InverseKinematics | null>(null);
  const rightIkRef = useRef<InverseKinematics | null>(null);

  // Инициализация IK систем для обеих рук
  useEffect(() => {
    const leftFinalPosition = leftBasePosition || leftActualBasePosition;
    const rightFinalPosition = rightBasePosition || rightActualBasePosition;
    
    leftIkRef.current = new InverseKinematics(segmentLengths, leftFinalPosition);
    rightIkRef.current = new InverseKinematics(segmentLengths, rightFinalPosition);
    
    setLeftActualBasePosition(leftFinalPosition);
    setRightActualBasePosition(rightFinalPosition);
  }, [segmentLengths, leftBasePosition, rightBasePosition, leftActualBasePosition, rightActualBasePosition]);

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
      
      // Обновляем базовые позиции для двух манипуляторов
      const leftNewBasePosition = { 
        x: window.innerWidth / 3, 
        y: window.innerHeight - 60 // На уровне конвейера
      };
      const rightNewBasePosition = { 
        x: (window.innerWidth / 3) * 2, 
        y: window.innerHeight - 60 // На уровне конвейера
      };
      
      setLeftActualBasePosition(leftNewBasePosition);
      setRightActualBasePosition(rightNewBasePosition);
      
      if (leftIkRef.current) {
        leftIkRef.current.setBasePosition(leftNewBasePosition);
      }
      if (rightIkRef.current) {
        rightIkRef.current.setBasePosition(rightNewBasePosition);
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

  // Функция рисования двух роборук
  const drawArm = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !leftIkRef.current || !rightIkRef.current) return;

    // Очистка канваса
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Рисование промышленного фона с конвейерной лентой
    const drawIndustrialBackground = () => {
      // Конвейерная лента
      const beltHeight = 60;
      const beltY = canvas.height - beltHeight;
      
      // Основание конвейера
      const beltGradient = ctx.createLinearGradient(0, beltY, 0, canvas.height);
      beltGradient.addColorStop(0, '#34495e');
      beltGradient.addColorStop(0.5, '#2c3e50');
      beltGradient.addColorStop(1, '#1a252f');
      
      ctx.fillStyle = beltGradient;
      ctx.fillRect(0, beltY, canvas.width, beltHeight);
      
      // Заклепки на конвейере
      ctx.fillStyle = '#2c3e50';
      for (let x = 20; x < canvas.width; x += 40) {
        ctx.beginPath();
        ctx.arc(x, beltY + 15, 3, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.beginPath();
        ctx.arc(x, canvas.height - 15, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      
      // Верхняя граница конвейера
      ctx.strokeStyle = '#1a252f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, beltY);
      ctx.lineTo(canvas.width, beltY);
      ctx.stroke();
    };

    drawIndustrialBackground();

    // Функция рисования одного манипулятора
    const drawSingleArm = (ikRef: React.MutableRefObject<InverseKinematics | null>, basePos: Vector2D, armColorOverride?: string) => {
      if (!ikRef.current) return;
      
      const segments = ikRef.current.solve(mousePosition);
      const currentArmColor = armColorOverride || armColor;

      // Функция рисования основания
      const drawBase = (position: Vector2D) => {
        const baseRadius = 25;
        
        // Тень основания
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.beginPath();
        ctx.ellipse(position.x + 3, position.y + 3, baseRadius + 5, baseRadius/2, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Основное основание
        const baseGradient = ctx.createRadialGradient(
          position.x - 8, position.y - 8, 0,
          position.x, position.y, baseRadius
        );
        baseGradient.addColorStop(0, '#5dade2');
        baseGradient.addColorStop(0.7, '#3498db');
        baseGradient.addColorStop(1, '#2980b9');
        
        ctx.fillStyle = baseGradient;
        ctx.beginPath();
        ctx.arc(position.x, position.y, baseRadius, 0, Math.PI * 2);
        ctx.fill();
        
        // Блик на основании
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.beginPath();
        ctx.arc(position.x - 6, position.y - 6, 8, 0, Math.PI * 2);
        ctx.fill();
        
        // Центральное крепление
        ctx.fillStyle = '#34495e';
        ctx.beginPath();
        ctx.arc(position.x, position.y, 8, 0, Math.PI * 2);
        ctx.fill();
      };

      // Рисование основания
      drawBase(basePos);

      // Рисование сегментов с объёмом
      let currentPos = basePos;
      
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
        
        // Разные цвета для левого и правого манипулятора
        if (currentArmColor === '#f39c12') {
          segmentGradient.addColorStop(0, '#f39c12');
          segmentGradient.addColorStop(0.5, '#e67e22');
          segmentGradient.addColorStop(1, '#d35400');
        } else {
          segmentGradient.addColorStop(0, '#4a90e2');
          segmentGradient.addColorStop(0.5, '#357abd');
          segmentGradient.addColorStop(1, '#2c5aa0');
        }
        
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
      ctx.arc(currentPos.x + 2, currentPos.y + 2, 8, 0, Math.PI * 2);
      ctx.fill();
      
      // Основной захват
      const gripperGradient = ctx.createRadialGradient(
        currentPos.x - 3, currentPos.y - 3, 0,
        currentPos.x, currentPos.y, 6
      );
      gripperGradient.addColorStop(0, '#2c3e50');
      gripperGradient.addColorStop(0.7, '#34495e');
      gripperGradient.addColorStop(1, '#2c3e50');
      
      ctx.fillStyle = gripperGradient;
      ctx.beginPath();
      ctx.arc(currentPos.x, currentPos.y, 6, 0, Math.PI * 2);
      ctx.fill();
      
      // Блик на захвате
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.beginPath();
      ctx.arc(currentPos.x - 2, currentPos.y - 2, 2, 0, Math.PI * 2);
      ctx.fill();
    };

    // Рисуем левый манипулятор (синий)
    drawSingleArm(leftIkRef, leftActualBasePosition, '#3498db');
    
    // Рисуем правый манипулятор (оранжевый)
    drawSingleArm(rightIkRef, rightActualBasePosition, '#f39c12');

    // Рисование цели (позиция мыши) с эффектами
    ctx.save();
    
    // Пульсирующий эффект
    const pulseScale = 1 + Math.sin(Date.now() * 0.005) * 0.1;
    
    // Внешнее свечение
    ctx.shadowColor = '#e74c3c';
    ctx.shadowBlur = 15;
    ctx.strokeStyle = '#e74c3c';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(mousePosition.x, mousePosition.y, 12 * pulseScale, 0, Math.PI * 2);
    ctx.stroke();
    
    // Внутренняя точка
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#e74c3c';
    ctx.beginPath();
    ctx.arc(mousePosition.x, mousePosition.y, 4, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.setLineDash([]);
    ctx.restore();
  }, [mousePosition, leftActualBasePosition, rightActualBasePosition, strokeWidth, baseColor, armColor, jointColor]);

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
        background: 'linear-gradient(to bottom, #4a90a4 0%, #5f9ea0 20%, #6fa3a8 50%, #7fb3b3 80%, #8fc0c0 100%)'
      }}
    />
  );
};

export default RoboticArm;