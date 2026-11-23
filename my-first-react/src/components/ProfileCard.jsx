function ProfileCard({ name, role, skills = [] }) {
    return (
        <div className="card">
            <h2>{name}</h2>
            <p>{role}</p>
            <ul>
                {
                    skills.map((skill) => (
                        <li key={skill}>{skill}</li>
                    ))
                }
            </ul>
        </div>
    );
}

export default ProfileCard;