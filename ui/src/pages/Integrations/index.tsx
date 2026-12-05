import React, {useState} from "react";
import useFetch from "../../hooks/useFetch";
import Spinner from "../../components/Spinner";
import {Alert, Button, Modal, Table} from "react-bootstrap";
import PageHeader from "../../components/PageHeader";
import IntegrationModal from "./IntegrationModal";
import NewIntegrationModal from "./NewIntegrationModal";
import apiService from "../../services/api.service";
import { toast } from "react-toastify";
const integrationListUrl = "integrations";

// Same names the integration form offers
const providerLabels: Record<string, string> = {
  localfs: "Directory in file system",
  webdav: "WebDAV",
  ftp: "FTP",
  dropbox: "Dropbox",
  webhook: "Messaging webhook",
  ics: "ICS Calendar",
};
const providerLabel = (p: string) => providerLabels[p] || p;

const NewIntegration = 1;
const UpdateIntegration = 2;
const Integrations = () => {
  const [index, setIndex] = useState(0);
  const { data: integrationList, error, loading } = useFetch(`${integrationListUrl}`, index);
  const [ state, setState ] = useState({showModal: 0, modalIntegration: null});
  const refresh = () =>{
    setIndex(previous => previous+1)
  }

  function openModal(index: number) {
    if (!integrationList) return;
    const integration = integrationList[index];
    setState({
      showModal: UpdateIntegration,
      modalIntegration: integration,
    });
  }
  function closeModal() {
    setState({
      showModal: 0,
      modalIntegration: null,
    });
  }

  if (loading) {
    return <Spinner />
  }

  if (error) {
    return (
      <div className="page">
        <PageHeader title="Integrations" />
        <Alert variant="danger">
          Integrations could not be loaded (error {error.status}{error.statusText ? `: ${error.statusText}` : ""}). Reload the page to try again.
        </Alert>
      </div>
    );
  }

  const newIntegration = () => {
    setState({
      showModal: NewIntegration,
      modalIntegration: null
    });
  }

  const onSave  = () => {
    closeModal();
    refresh();
  }

  const remove = async (e, id, name) => {
    e.preventDefault()
    e.stopPropagation()
    if (!window.confirm(`Are you sure you want to delete integration: ${name}?`))
      return false

    try{
      await apiService.deleteintegration(id)
      refresh()
    } catch(e){
        toast.error('Error:'+ e)
    }
  }

  return (
    <div className="page">
      <PageHeader title="Integrations">
        <Button onClick={newIntegration}>New integration</Button>
      </PageHeader>
      {!integrationList.length ? (
        <div className="data-panel empty-state">
          <h2>No integrations yet</h2>
          <p>Integrations let the tablet reach your own storage, calendars and webhooks through this server.</p>
          <Button onClick={newIntegration}>New integration</Button>
        </div>
      ) : (
        <div className="data-panel">
          <Table hover responsive>
            <thead>
              <tr>
                <th>Name</th>
                <th>Provider</th>
                <th className="d-none d-md-table-cell">ID</th>
                <th><span className="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {integrationList.map((i, index) => (
                <tr key={i.ID} onClick={() => openModal(index)} style={{ cursor: "pointer" }}>
                  <td className="fw-medium">{i.Name}</td>
                  <td>{providerLabel(i.Provider)}</td>
                  <td className="cell-id d-none d-md-table-cell">{i.ID}</td>
                  <td className="cell-actions">
                    <Button size="sm" variant="outline-secondary" onClick={(e) => { e.stopPropagation(); openModal(index); }}>Edit</Button>
                    <Button size="sm" variant="outline-danger" onClick={(e) => remove(e,i.ID,i.Name)}>Delete</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
      <Modal show={state.showModal === UpdateIntegration} onHide={closeModal} className="transparent-modal">
        <IntegrationModal integration={state.modalIntegration} onSave={onSave} onClose={closeModal} headerText={`Edit integration: ${state.modalIntegration?.Name}`} />
      </Modal>
      <Modal show={state.showModal === NewIntegration} onHide={closeModal} className="transparent-modal">
        <NewIntegrationModal onSave={onSave} onClose={closeModal} />
      </Modal>
    </div>
  );
};

export default Integrations;
