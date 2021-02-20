# Deployment instructions
## Step 1: 
git clone https://github.com/Monoxor/proximity-dp.git proximity

git checkout __BRANCH NAME__

## Step 2:
Update Environment variables in Docker file

## Step 3:
Update config/proximity-dp.yaml file with virtual service and it's policies 


## Step 4:
create config/{{policiesDir}} and add all the polices, Make sure policy file name and package name in case of authz policy matches the config file

## Step: 5
Build and run docker container