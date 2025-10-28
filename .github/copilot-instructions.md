# React Robotic Arm Manipulator Project

This project is a React SPA featuring a 5-part robotic arm manipulator that follows the mouse cursor using inverse kinematics. The arm is fixed at the bottom and bends at joint points like industrial robots.

## Project Features
- 5-segment robotic arm with inverse kinematics
- FABRIK algorithm implementation
- Real-time mouse tracking
- Canvas-based 2D rendering
- Responsive design
- TypeScript support

## Technical Implementation
- React 18 with TypeScript
- Vite for build tooling
- Custom inverse kinematics utilities
- Canvas API for rendering
- CSS3 animations and styling

## Usage
Run `npm run dev` to start the development server. Move your mouse around the screen to see the robotic arm follow the cursor.

## Known Issues
- Requires Node.js 20.19+ or 22.12+ for Vite compatibility