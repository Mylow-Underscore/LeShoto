import { NeonRobot3D } from "@/components/characters/NeonRobot3D";

const WavingCharacter2 = () => {
    return (
        <>
            <div className="absolute bottom-5 left-5 z-10 h-[300px] w-[180px] max-md:hidden md:flex">
                <NeonRobot3D pose="wave" className="h-full w-full" />
            </div>
            <div className="absolute bottom-[25px] left-0 z-10 h-[240px] w-[120px] max-md:flex md:hidden">
                <NeonRobot3D pose="wave" className="h-full w-full" />
            </div>
        </>
    );
};

export default WavingCharacter2;