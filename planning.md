Simple express js based microservices based backend.

There will be three services as follow:
1) gateway service its the entry point to the backend. It has the authorisation and authentication module using OAuth2. It has all the user profile. runs on port 4000
2) tenant1 this service is a actual business resources for client1. runs on port 4001
3) tenant2 this is same as tenant1 but for client2's data. runs on port 4002

tenant1 and tenant2 knows gateway exits but, they don't know that other tenant exist.

When the user request for resource they request to gateway using public end-points for this implementation purposes lets call it `/api/products`.
based on the authorisation the gateway determines which tenant to forward this request.

The authorisation token (jwt) should have the tenant information in it.
Each tenant will have its won db. in gateway we will have users and api clients info and way to register more users and clients. one of the registration parameter will be tenant id. 

There should be a docker deployment for each service. use postgresql as a database engine. 
Manage proper git repo with regular commits.