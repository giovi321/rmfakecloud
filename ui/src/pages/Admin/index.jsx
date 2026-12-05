import UserList from "./UserList";
import TemplateList from "./TemplateList";

const Home = () => {
  return (
    <div className="page">
      <UserList />
      <TemplateList />
    </div>
  );
};

export default Home;
