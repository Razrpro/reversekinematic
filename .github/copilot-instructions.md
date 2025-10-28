# React Dual Robotic Arms Manipulator Project

This project is a React SPA featuring dual 5-part robotic arm manipulators that work in sync following the mouse cursor using inverse kinematics. Both arms are fixed on an industrial conveyor belt like industrial robots.

## Project Features
- Dual 5-segment robotic arms with inverse kinematics
- FABRIK algorithm implementation
- Real-time mouse tracking for both arms
- Canvas-based 2D rendering with 3D effects
- Industrial conveyor belt environment
- Responsive design
- TypeScript support

## Technical Implementation
- React 18 with TypeScript
- Vite for build tooling
- Custom inverse kinematics utilities
- Canvas API for rendering with gradients and shadows
- CSS3 animations and styling
- Dual manipulator coordination

## Usage
Run `npm run dev` to start the development server. Move your mouse around the screen to see both robotic arms follow the cursor in perfect synchronization.

## Known Issues
- Requires Node.js 20.19+ or 22.12+ for Vite compatibility