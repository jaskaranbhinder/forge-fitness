function RecentActivity({ activities = [] }) {
  return (
    <section className="dashboard-section activity-section" aria-labelledby="recent-activity-heading">
      <h2 className="dashboard-eyebrow" id="recent-activity-heading">RECENT ACTIVITY</h2>
      {activities.length === 0 ? (
        <div className="activity-empty">
          <p className="activity-empty__title">No workouts yet.</p>
          <p className="activity-empty__description">Your completed workouts will appear here.</p>
        </div>
      ) : (
        <ul className="activity-list">
          {activities.map((activity) => (
            <li className="activity-list__item" key={activity.id}>
              <span>{activity.title}</span>
              <time dateTime={activity.dateTime}>{activity.dateLabel}</time>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default RecentActivity
