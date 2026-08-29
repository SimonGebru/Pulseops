import IncidentCard from "./IncidentCard";


type Incident = {
  id: string;
  monitorId: string;
  status: "OPEN" | "RESOLVED";
  reason: string | null;
  startedAt: string;
  resolvedAt: string | null;
  createdAt: string;
  monitor: {
    name: string;
    url: string;
  };
};


type IncidentListProps = {
  incidents: Incident[];
};


function IncidentList({
  incidents,
}: IncidentListProps) {

  if (incidents.length === 0) {
    return null;
  }


  return (
    <section className="incidents-section">

      <div className="section-header">
        <div>
          <h2 className="section-header__title">
            Active incidents
          </h2>

          <p className="section-header__description">
            Problems detected on your monitored services.
          </p>
        </div>
      </div>


      <div className="incidents-list">
        {incidents.map((incident) => (
          <IncidentCard
            key={incident.id}
            incident={incident}
          />
        ))}
      </div>

    </section>
  );
}

export default IncidentList;