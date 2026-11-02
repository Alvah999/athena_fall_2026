function boilWater(){
    return new Promise((resolve, reject) => {
        console.log("Water starts boiling");

        setTimeout(()=> {
            let succes = true;

            if(succes){
                resolve("Water Boiled. Make The Tea.")
            }else{
                reject("No Electricity.")
            }
        }, 4000);
        
    })
}

async function makeTea() {console.log();
    console.log("Tea is being made");

    let result = await boilWater();

    console.log("Result:", result);

    console.log("Let's drink tea.");
}

makeTea();