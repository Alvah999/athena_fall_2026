function Header({title = "React"}){
    return(
        <header>
            <h1>{title}</h1>
            <nav>
                <a href="#">Home</a>|
                <a href="#">About</a>|
                <a href="#">Contact</a>
            </nav>
        </header>
    )
}

export default Header;