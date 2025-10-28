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
  solve(target: Vector2D, iterations: number = 10): ArmSegment[] {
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

    // FABRIK алгоритм
    for (let iter = 0; iter < iterations; iter++) {
      // Обратный проход (от цели к основанию)
      let currentTarget = { ...target };
      
      for (let i = segments.length - 1; i >= 0; i--) {
        const segment = segments[i];
        const startPos = i === 0 ? this.basePosition : segments[i - 1].position;
        
        // Направление от текущей позиции к цели
        const direction = this.normalize(this.subtract(currentTarget, startPos));
        
        // Новая позиция конца сегмента
        segment.position = this.subtract(currentTarget, this.multiply(direction, segment.length));
        segment.angle = Math.atan2(direction.y, direction.x);
        
        currentTarget = segment.position;
      }

      // Прямой проход (от основания к цели)
      let currentPos = { ...this.basePosition };
      
      for (let i = 0; i < segments.length; i++) {
        const segment = segments[i];
        const endPos = this.add(segment.position, this.multiply(
          { x: Math.cos(segment.angle), y: Math.sin(segment.angle) }, 
          segment.length
        ));
        
        const direction = this.normalize(this.subtract(endPos, currentPos));
        segment.angle = Math.atan2(direction.y, direction.x);
        segment.position = currentPos;
        
        currentPos = this.add(currentPos, this.multiply(direction, segment.length));
      }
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