import PageHeader from "../../components/PageHeader";
import { useAuthState } from "../../common/useAuthContext";

import ResetPassword from "./ResetPassword";

const Home = () => {
  const { state: { user } } = useAuthState();
  return (
    <div className="page">
      <div className="page-narrow">
        <PageHeader title="Profile" />
        <p className="page-lede">
          Signed in as <strong>{user.UserID}</strong>
          {user.scopes === "sync15" && <>, using sync 1.5</>}
        </p>
        <ResetPassword />
      </div>
    </div>
  );
};

export default Home;
