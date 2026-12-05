import {useState} from "react";
import { toast } from "react-toastify";
import { Alert, Button, Modal, Table } from "react-bootstrap";

import useFetch from "../../hooks/useFetch";
import Spinner from "../../components/Spinner";
import PageHeader from "../../components/PageHeader";
import UserProfileModal from "./UserProfileModal";
import NewUserModal from "./NewUserModal";
import apiService from "../../services/api.service";
import { formatDate } from "../../common/date";

const userListUrl = "users";

const NewUser = 1;
const UpdateUser = 2;

export default function UserList() {
  const [index, setIndex] = useState(false);
  const { data: userList, error, loading } = useFetch(`${userListUrl}`, index);
  const [ state, setState ] = useState({showModal: 0, modalUser: null});
  const refresh = () =>{
    setIndex(previous => previous+1)
  }

  function openModal(index) {
    let user = userList[index];
    setState({
      showModal: UpdateUser,
      modalUser: user,
    });
  }

  function closeModal() {
    setState({
      showModal: 0,
      modalUser: null,
    });
  }

  if (loading) {
    return <Spinner />
  }

  if (error) {
    return (
      <>
        <PageHeader title="Users" />
        <Alert variant="danger">
          Users could not be loaded (error {error.status}{error.statusText ? `: ${error.statusText}` : ""}). Reload the page to try again.
        </Alert>
      </>
    );
  }

  if (!userList.length) {
    return <div>No users</div>;
  }
  const newUser = e => {
    setState({
      showModal: NewUser,
    });
  }

  const onSave  = () => {
    closeModal();
    refresh();
  }

  // Revocation without deletion: the account keeps its documents, the tablet
  // stops syncing at its next token renewal.
  const toggleDisabled = async (e, user) => {
    e.preventDefault()
    e.stopPropagation()
    const next = !user.disabled
    if (next && !window.confirm(`Disable ${user.userid}? Their tablet stops syncing within 3 hours. Documents are kept.`))
      return false

    try{
      await apiService.setuserdisabled(user.userid, next)
      refresh()
    } catch(err){
      toast.error('Error:'+ err)
    }
  }

  const remove = async (e, id) => {
    e.preventDefault()
    e.stopPropagation()
    if (!window.confirm(`Are you sure you want to delete user: ${id}?`))
      return false

    try{
      await apiService.deleteuser(id)
      refresh()
    } catch(e){
      toast.error('Error:'+ e)
    }
  }
  // const handleSave = async e => {
  //   e.preventDefault()
  //   try {
  //     await apiService.createuser({
  //       userid: profileForm.userid,
  //       email: profileForm.email,
  //       newPassword: profileForm.password,
  //     });
  //     hide()
  //     refresh()
  //
  //   } catch (e) {
  //     setFormErrors({ error: e.toString()});
  //   }
  // }
  //
  // const handleChange = ({ target }) => {
  //   setProfileForm({ ...profileForm, [target.name]: target.value });
  // }

  return (
    <>
      <PageHeader title="Users">
        <Button onClick={newUser}>New user</Button>
      </PageHeader>
      <div className="data-panel">
        <Table hover responsive>
          <thead>
            <tr>
              <th>User ID</th>
              <th>Email</th>
              <th>Name</th>
              <th>Role</th>
              <th>Status</th>
              <th>Created</th>
              <th><span className="visually-hidden">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {userList.map((x, index) => (
              <tr key={x.userid} onClick={() => openModal(index)} style={{ cursor: "pointer" }}>
                <td className="fw-medium">{x.userid}</td>
                <td>{x.email}</td>
                <td>{x.Name}</td>
                <td>{x.isAdmin ? "Admin" : "User"}</td>
                <td className={x.disabled ? "status-disabled" : ""}>{x.disabled ? "Disabled" : "Active"}</td>
                <td className="text-nowrap" style={{ fontVariantNumeric: "tabular-nums" }}>{formatDate(x.CreatedAt)}</td>
                <td className="cell-actions">
                  <Button
                    size="sm"
                    variant="outline-secondary"
                    onClick={(e) => toggleDisabled(e, x)}
                  >
                    {x.disabled ? "Enable" : "Disable"}
                  </Button>
                  <Button size="sm" variant="outline-danger" onClick={(e) => remove(e,x.userid)}>Delete</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>

      <Modal show={state.showModal === UpdateUser} onHide={closeModal} className="transparent-modal">
        <UserProfileModal user={state.modalUser} onSave={onSave} onClose={closeModal} headerText={`Edit user: ${state.modalUser?.userid}`} />
      </Modal>
      <Modal show={state.showModal === NewUser} onHide={closeModal} className="transparent-modal">
        <NewUserModal onSave={onSave} onClose={closeModal} />
      </Modal>
    </>
  );
}
