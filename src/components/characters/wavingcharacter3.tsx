import { NeonRobot3D } from "@/components/characters/NeonRobot3D";

const WavingCharacter3 = () => {
    return (
        <>
            <div className="absolute bottom-5 left-5 z-10 h-[360px] w-[265px] max-md:hidden md:flex">
                <NeonRobot3D pose="cheer" className="h-full w-full" />
            </div>
            <div className="absolute top-0 right-5 z-10 h-[215px] w-[145px] max-md:flex md:hidden">
                <NeonRobot3D pose="cheer" className="h-full w-full" />
            </div>
        </>
    );
};

export default WavingCharacter3;