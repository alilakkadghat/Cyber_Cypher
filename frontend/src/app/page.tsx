/* eslint-disable @typescript-eslint/ban-ts-comment */
import Dashboard from '@/components/Dashboard';
import Spline from '@splinetool/react-spline/next';

export default function Home() {
  return (
    <Dashboard
      hero={
        <div className="w-full h-[500px] mb-8 flex items-center justify-center relative z-0">
          <Spline
            scene="https://prod.spline.design/XgKnuBU30anGTeIK/scene.splinecode"
          />
        </div>
      }
    />
  );
}
