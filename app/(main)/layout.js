import { checkUser } from "@/lib/checkUser";

const MainLayout = async ({ children }) => {
  // Make sure the signed-in user has a DB row before any page in the app
  // queries it. (This used to run in the header on every page.)
  await checkUser();

  return (
    <div className="relative min-h-screen w-full">
      <div className="fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-background/10 backdrop-blur-[2px]" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background/5" />
      </div>

      <div className="relative z-10 min-h-screen pt-16 pb-20">{children}</div>
    </div>
  );
};

export default MainLayout;
