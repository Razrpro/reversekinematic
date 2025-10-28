// Утилиты для работы с векторами и обратной кинематикой
export interface Vector2D {
  x: number;
  y: number;
}

export interface ArmSegment {
  length: number;
  angle: number;
  position: Vector2D;
}

export class InverseKinematics {
  private segments: ArmSegment[];
  private basePosition: Vector2D;

  constructor(segmentLengths: number[], basePosition: Vector2D) {
    this.basePosition = basePosition;
    this.segments = segmentLengths.map((length) => ({
      length,
      angle: 0,
      position: { x: basePosition.x, y: basePosition.y }
    }));
  }

  // Алгоритм FABRIK (Forward And Backward Reaching Inverse Kinematics)
  solve(target: Vector2D, iterations: number = 15): ArmSegment[] {
    const segments = [...this.segments];
    const totalLength = segments.reduce((sum, seg) => sum + seg.length, 0);
    
    // Проверяем, достижима ли цель
    const distanceToTarget = this.distance(this.basePosition, target);
    
    if (distanceToTarget > totalLength) {
      // Цель недостижима, вытягиваем руку в направлении цели
      const direction = this.normalize(this.subtract(target, this.basePosition));
      let currentPos = { ...this.basePosition };
      
      segments.forEach((segment) => {
        segment.position = { ...currentPos };
        segment.angle = Math.atan2(direction.y, direction.x);
        currentPos = this.add(currentPos, this.multiply(direction, segment.length));
      });
      
      return segments;
    }

    // Массив позиций точек (начало каждого сегмента + конец последнего)
    const points: Vector2D[] = [];
    
    // Инициализируем позиции точек
    let currentPos = { ...this.basePosition };
    points.push({ ...currentPos });
    
    segments.forEach((segment) => {
      currentPos = this.add(currentPos, this.multiply(
        { x: Math.cos(segment.angle), y: Math.sin(segment.angle) }, 
        segment.length
      ));
      points.push({ ...currentPos });
    });

    // FABRIK алгоритм
    for (let iter = 0; iter < iterations; iter++) {
      // Обратный проход (от цели к основанию)
      points[points.length - 1] = { ...target };
      
      for (let i = points.length - 2; i >= 0; i--) {
        const currentPoint = points[i];
        const nextPoint = points[i + 1];
        const segmentLength = segments[i].length;
        
        // Направление от следующей точки к текущей
        const direction = this.normalize(this.subtract(currentPoint, nextPoint));
        
        // Новая позиция текущей точки на правильном расстоянии
        points[i] = this.add(nextPoint, this.multiply(direction, segmentLength));
      }

      // Прямой проход (от основания к цели)
      points[0] = { ...this.basePosition };
      
      for (let i = 1; i < points.length; i++) {
        const prevPoint = points[i - 1];
        const currentPoint = points[i];
        const segmentLength = segments[i - 1].length;
        
        // Направление от предыдущей точки к текущей
        const direction = this.normalize(this.subtract(currentPoint, prevPoint));
        
        // Новая позиция текущей точки на правильном расстоянии
        points[i] = this.add(prevPoint, this.multiply(direction, segmentLength));
      }

      // Проверяем сходимость
      const endEffectorDistance = this.distance(points[points.length - 1], target);
      if (endEffectorDistance < 1) {
        break;
      }
    }

    // Обновляем сегменты на основе найденных позиций
    for (let i = 0; i < segments.length; i++) {
      const startPoint = points[i];
      const endPoint = points[i + 1];
      
      segments[i].position = { ...startPoint };
      segments[i].angle = Math.atan2(endPoint.y - startPoint.y, endPoint.x - startPoint.x);
    }

    return segments;
  }

  private distance(a: Vector2D, b: Vector2D): number {
    return Math.sqrt((b.x - a.x) ** 2 + (b.y - a.y) ** 2);
  }

  private subtract(a: Vector2D, b: Vector2D): Vector2D {
    return { x: a.x - b.x, y: a.y - b.y };
  }

  private add(a: Vector2D, b: Vector2D): Vector2D {
    return { x: a.x + b.x, y: a.y + b.y };
  }

  private multiply(v: Vector2D, scalar: number): Vector2D {
    return { x: v.x * scalar, y: v.y * scalar };
  }

  private normalize(v: Vector2D): Vector2D {
    const length = Math.sqrt(v.x ** 2 + v.y ** 2);
    if (length === 0) return { x: 0, y: 0 };
    return { x: v.x / length, y: v.y / length };
  }

  getSegments(): ArmSegment[] {
    return this.segments;
  }

  setBasePosition(position: Vector2D): void {
    this.basePosition = position;
  }
}